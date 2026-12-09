"use client";

import Link from "next/link";
import { Cpu, Lock, MapPin } from "lucide-react";
import { useLanguage } from "@/context/LanguageContext";
import { LOCALE_META, SUPPORTED_LOCALES } from "@/lib/i18n";

interface FooterProps {
  storeName: string;
}

export function Footer({ storeName }: FooterProps) {
  const { language, setLanguage, t } = useLanguage();

  return (
    <footer className="mt-16 border-t border-zinc-800/80 bg-zinc-950">
      <div className="mx-auto flex max-w-7xl flex-col gap-6 px-4 py-8 sm:px-6 md:flex-row md:items-center md:justify-between lg:px-8">
        <div className="space-y-2">
          <div className="flex items-center gap-2.5">
            <div className="flex h-8 w-8 items-center justify-center rounded-lg border border-emerald-500/40 bg-emerald-500/15 text-emerald-400">
              <Cpu className="h-4 w-4" />
            </div>
            <span className="text-base font-bold text-zinc-50">{storeName}</span>
          </div>
          <p className="flex items-center gap-1.5 text-xs text-zinc-400">
            <MapPin className="h-3.5 w-3.5 text-emerald-400" />
            <span>{t("meta.location")}</span>
          </p>
          <p className="text-xs text-zinc-500">{t("meta.tagline")}</p>
        </div>

        <div className="flex flex-wrap items-center gap-3">
          <div className="flex items-center gap-1.5">
            {SUPPORTED_LOCALES.map((code) => {
              const active = language === code;
              return (
                <button
                  key={code}
                  type="button"
                  onClick={() => setLanguage(code)}
                  className={`rounded-lg border px-2.5 py-1 text-xs font-medium transition ${
                    active
                      ? "border-emerald-500/50 bg-emerald-500/15 text-emerald-300"
                      : "border-zinc-800 bg-zinc-900 text-zinc-400 hover:border-zinc-700 hover:text-zinc-200"
                  }`}
                >
                  {LOCALE_META[code].nativeLabel}
                </button>
              );
            })}
          </div>

          <span className="hidden h-4 w-px bg-zinc-800 sm:inline-block" />

          <Link
            href="/admin/login"
            className="inline-flex items-center gap-1.5 rounded-lg border border-zinc-800/80 bg-zinc-900/60 px-3 py-1.5 text-xs font-medium text-zinc-400 transition hover:border-zinc-700 hover:text-zinc-200"
          >
            <Lock className="h-3.5 w-3.5" />
            <span>{t("nav.admin")}</span>
          </Link>
        </div>
      </div>
    </footer>
  );
}
