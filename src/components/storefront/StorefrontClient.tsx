"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { CheckCircle2, PackageSearch, RotateCcw } from "lucide-react";
import { useCart } from "@/context/CartContext";
import { useLanguage } from "@/context/LanguageContext";
import type {
  StorefrontCategory,
  StorefrontProduct,
  StorefrontSettings,
} from "@/types/catalog";
import { CartDrawer } from "./CartDrawer";
import { CategoryBar } from "./CategoryBar";
import { Footer } from "./Footer";
import { Header } from "./Header";
import { HeroBanner } from "./HeroBanner";
import { ProductCard } from "./ProductCard";
import { ProductQuickViewModal } from "./ProductQuickViewModal";

interface StorefrontClientProps {
  initialSettings: StorefrontSettings;
  initialCategories: StorefrontCategory[];
  initialProducts: StorefrontProduct[];
}

export function StorefrontClient({
  initialSettings,
  initialCategories,
  initialProducts,
}: StorefrontClientProps) {
  const { t, getLocalizedField, formatPrice } = useLanguage();
  const { addItem, totalItems, openCart } = useCart();

  const [categories] = useState<StorefrontCategory[]>(initialCategories);
  const [products, setProducts] = useState<StorefrontProduct[]>(initialProducts);
  const [selectedCategory, setSelectedCategory] = useState("");
  const [searchInput, setSearchInput] = useState("");
  const [debouncedSearch, setDebouncedSearch] = useState("");
  const [inStockOnly, setInStockOnly] = useState(false);
  const [featuredOnly, setFeaturedOnly] = useState(false);
  const [isLoading, setIsLoading] = useState(false);
  const [quickViewProduct, setQuickViewProduct] =
    useState<StorefrontProduct | null>(null);
  const [toastMessage, setToastMessage] = useState<string | null>(null);

  const isFirstRender = useRef(true);
  const toastTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  const currencySymbol = initialSettings.currencySymbol || "₺";
  const storeName = initialSettings.storeName || "A Tech";
  const totalProductsCount = initialProducts.length;

  const showToast = useCallback((message: string) => {
    setToastMessage(message);
    if (toastTimerRef.current) {
      clearTimeout(toastTimerRef.current);
    }
    toastTimerRef.current = setTimeout(() => {
      setToastMessage(null);
    }, 2800);
  }, []);

  useEffect(() => {
    return () => {
      if (toastTimerRef.current) clearTimeout(toastTimerRef.current);
    };
  }, []);

  // Debounce search input (250ms)
  useEffect(() => {
    const timer = setTimeout(() => {
      setDebouncedSearch(searchInput.trim());
    }, 250);
    return () => clearTimeout(timer);
  }, [searchInput]);

  // Fetch filtered products from /api/products whenever filters change
  useEffect(() => {
    if (isFirstRender.current) {
      isFirstRender.current = false;
      return;
    }

    const controller = new AbortController();
    const params = new URLSearchParams();
    if (selectedCategory) params.set("category", selectedCategory);
    if (debouncedSearch) params.set("search", debouncedSearch);
    if (inStockOnly) params.set("inStockOnly", "true");
    if (featuredOnly) params.set("featured", "true");

    const queryString = params.toString();
    const url = queryString ? `/api/products?${queryString}` : "/api/products";

    async function fetchProducts() {
      setIsLoading(true);
      try {
        const response = await fetch(url, { signal: controller.signal });
        if (!response.ok) throw new Error("Failed to load products");
        const data = (await response.json()) as StorefrontProduct[];
        setProducts(data);
      } catch (err) {
        if ((err as Error).name !== "AbortError") {
          console.error("Failed to fetch filtered products:", err);
        }
      } finally {
        if (!controller.signal.aborted) {
          setIsLoading(false);
        }
      }
    }

    fetchProducts();
    return () => controller.abort();
  }, [selectedCategory, debouncedSearch, inStockOnly, featuredOnly]);

  const hasActiveFilters = Boolean(
    selectedCategory || debouncedSearch || inStockOnly || featuredOnly
  );

  const handleClearFilters = useCallback(() => {
    setSelectedCategory("");
    setSearchInput("");
    setDebouncedSearch("");
    setInStockOnly(false);
    setFeaturedOnly(false);
  }, []);

  const handleLogoClick = useCallback(() => {
    handleClearFilters();
    window.scrollTo({ top: 0, behavior: "smooth" });
  }, [handleClearFilters]);

  const handleAddToCart = useCallback(
    (product: StorefrontProduct, quantity: number) => {
      addItem(product, quantity);
      const name = getLocalizedField(product, "name");
      const isWholesale = quantity >= product.minWholesaleQty;
      const unitPrice = isWholesale
        ? product.wholesalePrice
        : product.retailPrice;
      const tierLabel = isWholesale
        ? t("pricing.wholesaleLabel")
        : t("pricing.retailLabel");

      showToast(
        `${quantity}x ${name} • ${formatPrice(unitPrice * quantity, currencySymbol)} (${tierLabel})`
      );
    },
    [addItem, currencySymbol, formatPrice, getLocalizedField, showToast, t]
  );

  return (
    <div className="flex min-h-screen flex-col bg-zinc-950 text-zinc-50">
      <Header
        storeName={storeName}
        searchQuery={searchInput}
        onSearchChange={setSearchInput}
        onLogoClick={handleLogoClick}
        onCartClick={openCart}
        cartCount={totalItems}
      />

      <main className="mx-auto w-full max-w-7xl flex-1 space-y-6 px-4 py-6 sm:px-6 lg:px-8">
        <HeroBanner
          storeName={storeName}
          totalProducts={totalProductsCount}
          totalCategories={categories.length}
        />

        <CategoryBar
          categories={categories}
          selectedCategory={selectedCategory}
          onSelectCategory={setSelectedCategory}
          inStockOnly={inStockOnly}
          onToggleInStockOnly={() => setInStockOnly((prev) => !prev)}
          featuredOnly={featuredOnly}
          onToggleFeaturedOnly={() => setFeaturedOnly((prev) => !prev)}
          totalProductsCount={totalProductsCount}
        />

        {/* Results Meta & Clear Filters */}
        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-zinc-800/80 pb-3">
          <p className="text-xs font-medium text-zinc-400">
            {isLoading
              ? t("common.loading")
              : t("search.resultsCount", { count: products.length })}
          </p>

          {hasActiveFilters && (
            <button
              type="button"
              onClick={handleClearFilters}
              className="inline-flex items-center gap-1.5 rounded-lg border border-zinc-800 bg-zinc-900 px-2.5 py-1 text-xs font-medium text-zinc-300 transition hover:border-emerald-500/40 hover:text-emerald-300"
            >
              <RotateCcw className="h-3 w-3" />
              <span>{t("search.clearFilters")}</span>
            </button>
          )}
        </div>

        {/* Product Grid / Skeletons / Empty State */}
        {isLoading ? (
          <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4">
            {Array.from({ length: 8 }).map((_, idx) => (
              <div
                key={idx}
                className="overflow-hidden rounded-2xl border border-zinc-800 bg-zinc-900"
              >
                <div className="aspect-square w-full animate-pulse bg-zinc-800/70" />
                <div className="space-y-3 p-4">
                  <div className="h-3 w-20 animate-pulse rounded bg-zinc-800" />
                  <div className="h-4 w-full animate-pulse rounded bg-zinc-800" />
                  <div className="h-4 w-2/3 animate-pulse rounded bg-zinc-800" />
                  <div className="h-10 w-full animate-pulse rounded-xl bg-zinc-800/80" />
                  <div className="h-10 w-full animate-pulse rounded-xl bg-zinc-800/80" />
                </div>
              </div>
            ))}
          </div>
        ) : products.length === 0 ? (
          <div className="flex flex-col items-center justify-center rounded-2xl border border-zinc-800 bg-zinc-900/60 px-6 py-16 text-center">
            <div className="flex h-14 w-14 items-center justify-center rounded-2xl border border-zinc-800 bg-zinc-950 text-zinc-400">
              <PackageSearch className="h-7 w-7" />
            </div>
            <h2 className="mt-4 text-base font-semibold text-zinc-100">
              {t("search.noResults")}
            </h2>
            <p className="mt-1 max-w-md text-xs text-zinc-400">
              {t("search.noResultsHint")}
            </p>
            {hasActiveFilters && (
              <button
                type="button"
                onClick={handleClearFilters}
                className="mt-5 inline-flex items-center gap-2 rounded-xl bg-emerald-500 px-4 py-2 text-xs font-bold text-zinc-950 transition hover:bg-emerald-400"
              >
                <RotateCcw className="h-3.5 w-3.5" />
                <span>{t("search.clearFilters")}</span>
              </button>
            )}
          </div>
        ) : (
          <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4">
            {products.map((product) => (
              <ProductCard
                key={product.id}
                product={product}
                currencySymbol={currencySymbol}
                onQuickView={setQuickViewProduct}
                onAddToCart={handleAddToCart}
              />
            ))}
          </div>
        )}
      </main>

      <Footer storeName={storeName} />

      {/* Product Quick-View Modal */}
      {quickViewProduct && (
        <ProductQuickViewModal
          key={quickViewProduct.id}
          product={quickViewProduct}
          currencySymbol={currencySymbol}
          onClose={() => setQuickViewProduct(null)}
          onAddToCart={handleAddToCart}
        />
      )}

      {/* Slide-Over Cart & WhatsApp Checkout Drawer */}
      <CartDrawer initialSettings={initialSettings} />

      {/* Emerald Confirmation Toast */}
      {toastMessage && (
        <div
          role="status"
          aria-live="polite"
          className="fixed bottom-5 end-5 z-40 flex max-w-md items-center gap-3 rounded-xl border border-emerald-500/45 bg-zinc-900/95 px-4 py-3 text-xs font-medium text-zinc-100 shadow-2xl shadow-black/60 backdrop-blur"
        >
          <CheckCircle2 className="h-4 w-4 shrink-0 text-emerald-400" />
          <span className="line-clamp-2 flex-1">{toastMessage}</span>
          <button
            type="button"
            onClick={() => {
              setToastMessage(null);
              openCart();
            }}
            className="shrink-0 rounded-lg bg-emerald-500/20 px-2.5 py-1 text-[11px] font-bold text-emerald-300 transition hover:bg-emerald-500 hover:text-zinc-950"
          >
            {t("cart.viewCart")}
          </button>
        </div>
      )}
    </div>
  );
}
