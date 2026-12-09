"use client";

import React, {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
} from "react";
import {
  DEFAULT_LOCALE,
  Dictionary,
  Locale,
  formatCurrency,
  formatMessage,
  getDictionary,
  getDirection,
  isValidLocale,
} from "@/lib/i18n";

const STORAGE_KEY = "atech_language";

export interface LocalizableEntity {
  nameTr?: string | null;
  nameAr?: string | null;
  nameEn?: string | null;
  descriptionTr?: string | null;
  descriptionAr?: string | null;
  descriptionEn?: string | null;
}

interface LanguageContextValue {
  language: Locale;
  dir: "ltr" | "rtl";
  dictionary: Dictionary;
  setLanguage: (locale: Locale) => void;
  t: (key: string, params?: Record<string, string | number>) => string;
  getLocalizedField: (
    item: LocalizableEntity,
    field: "name" | "description"
  ) => string;
  formatPrice: (amount: number, currencySymbol?: string) => string;
}

const LanguageContext = createContext<LanguageContextValue | null>(null);

function resolveNestedKey(obj: Record<string, unknown>, path: string): string | null {
  const segments = path.split(".");
  let current: unknown = obj;

  for (const segment of segments) {
    if (current && typeof current === "object" && segment in current) {
      current = (current as Record<string, unknown>)[segment];
    } else {
      return null;
    }
  }

  return typeof current === "string" ? current : null;
}

export function LanguageProvider({ children }: { children: React.ReactNode }) {
  const [language, setLanguageState] = useState<Locale>(DEFAULT_LOCALE);

  useEffect(() => {
    try {
      const saved = window.localStorage.getItem(STORAGE_KEY);
      if (isValidLocale(saved) && saved !== DEFAULT_LOCALE) {
        // eslint-disable-next-line react-hooks/set-state-in-effect
        setLanguageState(saved);
      }
    } catch {
      // Ignore storage errors in restricted browsing contexts
    }
  }, []);

  useEffect(() => {
    const dir = getDirection(language);
    document.documentElement.lang = language;
    document.documentElement.dir = dir;
  }, [language]);

  const setLanguage = useCallback((nextLocale: Locale) => {
    setLanguageState(nextLocale);
    try {
      window.localStorage.setItem(STORAGE_KEY, nextLocale);
    } catch {
      // Ignore storage errors
    }
  }, []);

  const dictionary = useMemo(() => getDictionary(language), [language]);
  const dir = useMemo(() => getDirection(language), [language]);

  const t = useCallback(
    (key: string, params?: Record<string, string | number>): string => {
      const resolved =
        resolveNestedKey(dictionary as unknown as Record<string, unknown>, key) ??
        resolveNestedKey(
          getDictionary(DEFAULT_LOCALE) as unknown as Record<string, unknown>,
          key
        ) ??
        key;

      return params ? formatMessage(resolved, params) : resolved;
    },
    [dictionary]
  );

  const getLocalizedField = useCallback(
    (item: LocalizableEntity, field: "name" | "description"): string => {
      const trVal = field === "name" ? item.nameTr : item.descriptionTr;
      const arVal = field === "name" ? item.nameAr : item.descriptionAr;
      const enVal = field === "name" ? item.nameEn : item.descriptionEn;

      if (language === "ar") {
        return arVal?.trim() || trVal?.trim() || "";
      }
      if (language === "en") {
        return enVal?.trim() || trVal?.trim() || "";
      }
      return trVal?.trim() || "";
    },
    [language]
  );

  const formatPrice = useCallback(
    (amount: number, currencySymbol = "₺"): string =>
      formatCurrency(amount, currencySymbol, language),
    [language]
  );

  const value = useMemo<LanguageContextValue>(
    () => ({
      language,
      dir,
      dictionary,
      setLanguage,
      t,
      getLocalizedField,
      formatPrice,
    }),
    [language, dir, dictionary, setLanguage, t, getLocalizedField, formatPrice]
  );

  return (
    <LanguageContext.Provider value={value}>{children}</LanguageContext.Provider>
  );
}

export function useLanguage(): LanguageContextValue {
  const ctx = useContext(LanguageContext);
  if (!ctx) {
    throw new Error("useLanguage must be used within a LanguageProvider");
  }
  return ctx;
}
