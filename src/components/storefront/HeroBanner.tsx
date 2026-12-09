"use client";

import { BadgePercent, MapPin, MessageCircle, Sparkles } from "lucide-react";
import { useLanguage } from "@/context/LanguageContext";

interface HeroBannerProps {
  storeName: string;
  totalProducts: number;
  totalCategories: number;
}

export function HeroBanner({
  storeName,
  totalProducts,
  totalCategories,
}: HeroBannerProps) {
  const { t } = useLanguage();

  return (
    <section className="relative overflow-hidden rounded-2xl border border-zinc-800 bg-gradient-to-br from-zinc-900 via-zinc-950 to-emerald-950/35 px-5 py-6 sm:px-8 sm:py-7">
      {/* Subtle decorative glow */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute -end-20 -top-20 h-60 w-60 rounded-full bg-emerald-500/10 blur-3xl"
      />
      <div
        aria-hidden="true"
        className="pointer-events-none absolute -bottom-24 start-1/3 h-52 w-52 rounded-full bg-amber-500/10 blur-3xl"
      />

      <div className="relative flex flex-col gap-5 lg:flex-row lg:items-center lg:justify-between">
        <div className="max-w-2xl space-y-2.5">
          <div className="inline-flex items-center gap-2 rounded-full border border-emerald-500/35 bg-emerald-500/10 px-3 py-1 text-xs font-medium text-emerald-400">
            <MapPin className="h-3.5 w-3.5 shrink-0" />
            <span>
              {storeName} — {t("hero.badge")}
            </span>
          </div>

          <h1 className="text-2xl font-bold tracking-tight text-zinc-50 sm:text-3xl">
            {t("hero.title")}
          </h1>

          <p className="text-sm leading-relaxed text-zinc-400">
            {t("hero.subtitle")}
          </p>
        </div>

        {/* Highlight cues */}
        <div className="grid shrink-0 grid-cols-1 gap-2.5 sm:grid-cols-2 lg:w-[340px] lg:grid-cols-1">
          <div className="flex items-start gap-3 rounded-xl border border-amber-500/30 bg-amber-500/10 px-3.5 py-3">
            <div className="mt-0.5 flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-amber-500/20 text-amber-400">
              <BadgePercent className="h-4 w-4" />
            </div>
            <div className="min-w-0">
              <p className="text-xs font-semibold text-amber-300">
                {t("pricing.wholesaleLabel")} • {t("nav.wholesaleInfo")}
              </p>
              <p className="mt-0.5 text-xs text-zinc-300/90">
                {t("hero.retailWholesaleNote")}
              </p>
            </div>
          </div>

          <div className="flex items-center justify-between gap-3 rounded-xl border border-emerald-500/30 bg-emerald-500/10 px-3.5 py-2.5">
            <div className="flex items-center gap-2.5">
              <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-emerald-500/20 text-emerald-400">
                <MessageCircle className="h-4 w-4" />
              </div>
              <span className="text-xs font-semibold text-emerald-300">
                {t("cart.sendWhatsappOrder")}
              </span>
            </div>
            <div className="flex items-center gap-1.5 text-[11px] font-medium text-zinc-300">
              <Sparkles className="h-3.5 w-3.5 text-emerald-400" />
              <span>
                {totalCategories}/{totalProducts}
              </span>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
