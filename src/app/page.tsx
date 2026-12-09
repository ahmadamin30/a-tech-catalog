import Link from "next/link";
import {
  BatteryCharging,
  Cable,
  Headphones,
  Layers,
  MapPin,
  MonitorSmartphone,
  Shield,
  Smartphone,
  Sparkles,
  Zap,
} from "lucide-react";
import {
  SUPPORTED_LOCALES,
  LOCALE_META,
  formatCurrency,
  formatMessage,
  getDictionary,
  getDirection,
  getLocalizedField,
  normalizeLocale,
} from "@/lib/i18n";
import { prisma } from "@/lib/prisma";

export const dynamic = "force-dynamic";

const CATEGORY_ICONS: Record<string, React.ComponentType<{ className?: string }>> = {
  Shield,
  Smartphone,
  Zap,
  Cable,
  Headphones,
  MonitorSmartphone,
  Layers,
  BatteryCharging,
};

interface HomePageProps {
  searchParams: Promise<{ lang?: string }>;
}

export default async function HomePage({ searchParams }: HomePageProps) {
  const params = await searchParams;
  const locale = normalizeLocale(params.lang);
  const dir = getDirection(locale);
  const t = getDictionary(locale);

  const [settings, categories, featuredProducts, totalProducts] = await Promise.all([
    prisma.storeSettings.findUnique({ where: { id: "default" } }),
    prisma.category.findMany({
      orderBy: { sortOrder: "asc" },
      include: { _count: { select: { products: true } } },
    }),
    prisma.product.findMany({
      where: { featured: true },
      include: { category: true },
      orderBy: { createdAt: "desc" },
      take: 6,
    }),
    prisma.product.count(),
  ]);

  const currency = settings?.currencySymbol ?? "₺";
  const storeName = settings?.storeName ?? t.meta.siteTitle;

  return (
    <div dir={dir} className="min-h-screen bg-zinc-950 text-zinc-50">
      <header className="sticky top-0 z-20 border-b border-zinc-800/80 bg-zinc-950/90 backdrop-blur">
        <div className="mx-auto flex max-w-7xl items-center justify-between gap-4 px-4 py-4 sm:px-6 lg:px-8">
          <div className="flex items-center gap-3">
            <div className="flex h-10 w-10 items-center justify-center rounded-xl border border-emerald-500/40 bg-emerald-500/15 text-emerald-400">
              <Sparkles className="h-5 w-5" />
            </div>
            <div>
              <p className="text-base font-semibold tracking-tight text-zinc-50">
                {storeName}
              </p>
              <p className="flex items-center gap-1 text-xs text-zinc-400">
                <MapPin className="h-3.5 w-3.5 text-emerald-400" />
                {t.meta.location}
              </p>
            </div>
          </div>

          <nav className="flex items-center gap-2" aria-label={t.nav.language}>
            {SUPPORTED_LOCALES.map((code) => {
              const active = code === locale;
              return (
                <Link
                  key={code}
                  href={code === "tr" ? "/" : `/?lang=${code}`}
                  className={`rounded-lg px-3 py-1.5 text-xs font-medium transition ${
                    active
                      ? "bg-emerald-500 text-zinc-950 shadow-sm shadow-emerald-500/30"
                      : "border border-zinc-800 bg-zinc-900 text-zinc-300 hover:border-zinc-700 hover:text-zinc-50"
                  }`}
                >
                  {LOCALE_META[code].nativeLabel}
                </Link>
              );
            })}
          </nav>
        </div>
      </header>

      <main className="mx-auto max-w-7xl space-y-12 px-4 py-10 sm:px-6 lg:px-8">
        <section className="rounded-2xl border border-zinc-800 bg-zinc-900/80 p-6 sm:p-10">
          <div className="inline-flex items-center gap-2 rounded-full border border-emerald-500/30 bg-emerald-500/10 px-3.5 py-1 text-xs font-medium text-emerald-400">
            <span>{t.hero.badge}</span>
          </div>
          <h1 className="mt-4 max-w-3xl text-3xl font-bold tracking-tight text-zinc-50 sm:text-4xl">
            {t.hero.title}
          </h1>
          <p className="mt-3 max-w-2xl text-sm leading-relaxed text-zinc-400 sm:text-base">
            {t.hero.subtitle}
          </p>
          <div className="mt-6 flex flex-wrap items-center gap-3 text-xs text-zinc-400">
            <span className="rounded-lg border border-zinc-800 bg-zinc-950 px-3 py-1.5 text-zinc-200">
              {categories.length} {t.nav.categories}
            </span>
            <span className="rounded-lg border border-zinc-800 bg-zinc-950 px-3 py-1.5 text-zinc-200">
              {formatMessage(t.search.resultsCount, { count: totalProducts })}
            </span>
            <span className="rounded-lg border border-amber-500/35 bg-amber-500/10 px-3 py-1.5 text-amber-400">
              {t.hero.retailWholesaleNote}
            </span>
          </div>
        </section>

        <section className="space-y-4">
          <div className="flex items-center justify-between">
            <h2 className="text-lg font-semibold text-zinc-50">{t.nav.categories}</h2>
            <span className="text-xs text-zinc-400">{t.common.allCategories}</span>
          </div>
          <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
            {categories.map((category) => {
              const Icon = (category.icon && CATEGORY_ICONS[category.icon]) || Shield;
              const name = getLocalizedField(
                { tr: category.nameTr, ar: category.nameAr, en: category.nameEn },
                locale
              );
              return (
                <div
                  key={category.id}
                  className="flex items-center gap-3 rounded-xl border border-zinc-800 bg-zinc-900 p-4 transition hover:border-emerald-500/40"
                >
                  <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg bg-zinc-950 text-emerald-400 ring-1 ring-zinc-800">
                    <Icon className="h-5 w-5" />
                  </div>
                  <div className="min-w-0">
                    <p className="truncate text-sm font-medium text-zinc-50">{name}</p>
                    <p className="text-xs text-zinc-400">
                      {category._count.products} {t.common.pieces}
                    </p>
                  </div>
                </div>
              );
            })}
          </div>
        </section>

        <section className="space-y-4">
          <div className="flex items-center justify-between">
            <h2 className="text-lg font-semibold text-zinc-50">{t.search.featuredOnly}</h2>
            <span className="text-xs text-amber-400">{t.pricing.wholesaleLabel}</span>
          </div>
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {featuredProducts.map((product) => {
              const name = getLocalizedField(
                { tr: product.nameTr, ar: product.nameAr, en: product.nameEn },
                locale
              );
              const categoryName = getLocalizedField(
                {
                  tr: product.category.nameTr,
                  ar: product.category.nameAr,
                  en: product.category.nameEn,
                },
                locale
              );
              const savingsPct = Math.round(
                ((product.retailPrice - product.wholesalePrice) / product.retailPrice) * 100
              );

              return (
                <article
                  key={product.id}
                  className="flex flex-col overflow-hidden rounded-2xl border border-zinc-800 bg-zinc-900"
                >
                  <div className="relative aspect-[4/3] w-full overflow-hidden border-b border-zinc-800 bg-zinc-950">
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img
                      src={product.imageUrl}
                      alt={name}
                      className="h-full w-full object-cover"
                    />
                    <span className="absolute start-3 top-3 rounded-md border border-amber-500/40 bg-zinc-950/90 px-2.5 py-1 text-xs font-semibold text-amber-400">
                      {formatMessage(t.pricing.savingsBadge, { percent: savingsPct })}
                    </span>
                  </div>

                  <div className="flex flex-1 flex-col justify-between p-5">
                    <div>
                      <div className="flex items-center justify-between gap-2 text-xs text-zinc-400">
                        <span>{categoryName}</span>
                        {product.sku && (
                          <span className="font-mono text-[11px] text-zinc-500">
                            {product.sku}
                          </span>
                        )}
                      </div>
                      <h3 className="mt-1.5 text-base font-semibold text-zinc-50">
                        {name}
                      </h3>
                      {product.compatibleModels && (
                        <p className="mt-1.5 line-clamp-1 text-xs text-zinc-400">
                          {product.compatibleModels}
                        </p>
                      )}
                    </div>

                    <div className="mt-5 grid grid-cols-2 gap-2.5 border-t border-zinc-800 pt-4">
                      <div className="rounded-xl border border-zinc-800 bg-zinc-950 p-3">
                        <p className="text-[11px] text-zinc-400">{t.pricing.retailLabel}</p>
                        <p className="mt-0.5 text-base font-semibold text-zinc-100">
                          {formatCurrency(product.retailPrice, currency, locale)}
                        </p>
                      </div>
                      <div className="rounded-xl border border-amber-500/30 bg-amber-500/10 p-3">
                        <p className="text-[11px] text-amber-300">
                          {formatMessage(t.pricing.minQtyBadge, {
                            qty: product.minWholesaleQty,
                          })}
                        </p>
                        <p className="mt-0.5 text-base font-bold text-amber-400">
                          {formatCurrency(product.wholesalePrice, currency, locale)}
                        </p>
                      </div>
                    </div>
                  </div>
                </article>
              );
            })}
          </div>
        </section>
      </main>
    </div>
  );
}
