"use client";

import Link from "next/link";
import { Cpu, Lock, Search, ShoppingBag, X } from "lucide-react";
import { useLanguage } from "@/context/LanguageContext";
import { SUPPORTED_LOCALES, type Locale } from "@/lib/i18n";

interface HeaderProps {
  storeName: string;
  searchQuery: string;
  onSearchChange: (value: string) => void;
  onLogoClick: () => void;
  onCartPlaceholderClick?: () => void;
  cartCount?: number;
}

const LOCALE_SHORT_LABELS: Record<Locale, string> = {
  tr: "TR",
  ar: "AR",
  en: "EN",
};

export function Header({
  storeName,
  searchQuery,
  onSearchChange,
  onLogoClick,
  onCartPlaceholderClick,
  cartCount = 0,
}: HeaderProps) {
  const { language, setLanguage, t } = useLanguage();

  return (
    <header className="sticky top-0 z-30 border-b border-zinc-800/90 bg-zinc-950/90 backdrop-blur-md">
      <div className="mx-auto max-w-7xl px-4 py-3 sm:px-6 lg:px-8">
        <div className="flex items-center justify-between gap-3 md:gap-6">
          {/* Brand Logo */}
          <button
            type="button"
            onClick={onLogoClick}
            className="group flex shrink-0 items-center gap-2.5 text-start focus:outline-none"
          >
            <div className="flex h-10 w-10 items-center justify-center rounded-xl border border-emerald-500/40 bg-emerald-500/15 text-emerald-400 shadow-sm shadow-emerald-500/10 transition group-hover:border-emerald-400/60 group-hover:bg-emerald-500/20">
              <Cpu className="h-5 w-5" />
            </div>
            <div className="leading-tight">
              <span className="block text-lg font-bold tracking-tight text-zinc-50">
                {storeName}
              </span>
              <span className="hidden text-[11px] font-medium text-zinc-400 sm:block">
                {t("meta.location")}
              </span>
            </div>
          </button>

          {/* Desktop Search Bar */}
          <div className="relative hidden flex-1 max-w-2xl md:block">
            <Search
              className="pointer-events-none absolute start-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-zinc-400"
              aria-hidden="true"
            />
            <input
              type="search"
              value={searchQuery}
              onChange={(e) => onSearchChange(e.target.value)}
              placeholder={t("nav.searchPlaceholder")}
              aria-label={t("nav.searchPlaceholder")}
              className="w-full rounded-xl border border-zinc-800 bg-zinc-900/90 py-2.5 ps-10 pe-10 text-sm text-zinc-100 placeholder:text-zinc-500 transition focus:border-emerald-500/60 focus:bg-zinc-900 focus:outline-none focus:ring-2 focus:ring-emerald-500/20"
            />
            {searchQuery && (
              <button
                type="button"
                onClick={() => onSearchChange("")}
                aria-label={t("nav.close")}
                className="absolute end-3 top-1/2 -translate-y-1/2 rounded-md p-1 text-zinc-400 transition hover:bg-zinc-800 hover:text-zinc-100"
              >
                <X className="h-3.5 w-3.5" />
              </button>
            )}
          </div>

          {/* Right Controls: Language Switcher + Cart Placeholder + Subtle Admin Icon */}
          <div className="flex shrink-0 items-center gap-2 sm:gap-2.5">
            <div
              role="group"
              aria-label={t("nav.language")}
              className="inline-flex items-center rounded-xl border border-zinc-800 bg-zinc-900 p-1"
            >
              {SUPPORTED_LOCALES.map((code) => {
                const isActive = language === code;
                return (
                  <button
                    key={code}
                    type="button"
                    onClick={() => setLanguage(code)}
                    aria-pressed={isActive}
                    className={`rounded-lg px-2.5 py-1 text-xs font-semibold tracking-wide transition ${
                      isActive
                        ? "bg-emerald-500 text-zinc-950 shadow-sm shadow-emerald-500/30"
                        : "text-zinc-400 hover:text-zinc-100"
                    }`}
                  >
                    {LOCALE_SHORT_LABELS[code]}
                  </button>
                );
              })}
            </div>

            {/* Cart Trigger Placeholder */}
            <button
              type="button"
              onClick={onCartPlaceholderClick}
              aria-label={t("nav.cart")}
              title={t("nav.cart")}
              className="relative flex h-10 items-center gap-2 rounded-xl border border-zinc-800 bg-zinc-900 px-3 text-sm font-medium text-zinc-100 transition hover:border-emerald-500/50 hover:bg-zinc-800/80"
            >
              <ShoppingBag className="h-4 w-4 text-emerald-400" />
              <span className="hidden lg:inline">{t("nav.cart")}</span>
              <span className="inline-flex min-w-5 items-center justify-center rounded-full bg-emerald-500 px-1.5 py-0.5 text-[11px] font-bold leading-none text-zinc-950">
                {cartCount}
              </span>
            </button>

            <Link
              href="/admin/login"
              aria-label={t("nav.admin")}
              title={t("nav.admin")}
              className="hidden h-10 w-10 items-center justify-center rounded-xl border border-zinc-800 bg-zinc-900 text-zinc-400 transition hover:border-zinc-700 hover:text-zinc-100 sm:flex"
            >
              <Lock className="h-4 w-4" />
            </Link>
          </div>
        </div>

        {/* Mobile Search Bar */}
        <div className="relative mt-3 md:hidden">
          <Search
            className="pointer-events-none absolute start-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-zinc-400"
            aria-hidden="true"
          />
          <input
            type="search"
            value={searchQuery}
            onChange={(e) => onSearchChange(e.target.value)}
            placeholder={t("search.placeholder")}
            aria-label={t("search.placeholder")}
            className="w-full rounded-xl border border-zinc-800 bg-zinc-900/90 py-2.5 ps-10 pe-10 text-sm text-zinc-100 placeholder:text-zinc-500 transition focus:border-emerald-500/60 focus:bg-zinc-900 focus:outline-none focus:ring-2 focus:ring-emerald-500/20"
          />
          {searchQuery && (
            <button
              type="button"
              onClick={() => onSearchChange("")}
              aria-label={t("nav.close")}
              className="absolute end-3 top-1/2 -translate-y-1/2 rounded-md p-1 text-zinc-400 transition hover:bg-zinc-800 hover:text-zinc-100"
            >
              <X className="h-3.5 w-3.5" />
            </button>
          )}
        </div>
      </div>
    </header>
  );
}
