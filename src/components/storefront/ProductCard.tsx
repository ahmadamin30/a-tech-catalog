"use client";

import { useEffect, useRef, useState } from "react";
import {
  Check,
  CheckCircle2,
  Eye,
  Minus,
  Plus,
  ShoppingCart,
  Smartphone,
  Sparkles,
  Tag,
} from "lucide-react";
import { useLanguage } from "@/context/LanguageContext";
import type { StorefrontProduct } from "@/types/catalog";

interface ProductCardProps {
  product: StorefrontProduct;
  currencySymbol: string;
  onQuickView: (product: StorefrontProduct) => void;
  onAddToCart: (product: StorefrontProduct, quantity: number) => void;
}

export function ProductCard({
  product,
  currencySymbol,
  onQuickView,
  onAddToCart,
}: ProductCardProps) {
  const { t, getLocalizedField, formatPrice } = useLanguage();
  const [quantity, setQuantity] = useState(1);
  const [justAdded, setJustAdded] = useState(false);
  const addedTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(() => {
    return () => {
      if (addedTimerRef.current) clearTimeout(addedTimerRef.current);
    };
  }, []);

  const handleAddClick = () => {
    onAddToCart(product, quantity);
    setJustAdded(true);
    if (addedTimerRef.current) clearTimeout(addedTimerRef.current);
    addedTimerRef.current = setTimeout(() => setJustAdded(false), 1200);
  };

  const productName = getLocalizedField(product, "name");
  const categoryName = getLocalizedField(product.category, "name");
  const isWholesaleActive = quantity >= product.minWholesaleQty;
  const hasWholesaleDiscount = product.wholesalePrice < product.retailPrice;
  const savingsPercent =
    product.retailPrice > 0 && hasWholesaleDiscount
      ? Math.round(
          ((product.retailPrice - product.wholesalePrice) / product.retailPrice) *
            100
        )
      : 0;

  const decrement = () => setQuantity((q) => Math.max(1, q - 1));
  const increment = () => setQuantity((q) => Math.min(999, q + 1));

  return (
    <article className="group flex flex-col overflow-hidden rounded-2xl border border-zinc-800 bg-zinc-900 transition duration-200 hover:border-zinc-700 hover:shadow-lg hover:shadow-black/40">
      {/* Square Image Container */}
      <div className="relative aspect-square w-full overflow-hidden border-b border-zinc-800 bg-zinc-950">
        <button
          type="button"
          onClick={() => onQuickView(product)}
          aria-label={`${t("common.viewDetails")}: ${productName}`}
          className="block h-full w-full focus:outline-none"
        >
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            src={product.imageUrl || "/images/products/placeholder.svg"}
            alt={productName}
            loading="lazy"
            className={`h-full w-full object-cover transition-transform duration-300 group-hover:scale-105 ${
              !product.inStock ? "opacity-45 grayscale" : ""
            }`}
          />
        </button>

        {/* Sold Out Dimmed Overlay */}
        {!product.inStock && (
          <div className="pointer-events-none absolute inset-0 bg-zinc-950/40" />
        )}

        {/* Top-Start Stock Badge */}
        <div className="pointer-events-none absolute start-3 top-3 flex items-center gap-1.5">
          {product.inStock ? (
            <span className="inline-flex items-center gap-1 rounded-full border border-emerald-500/40 bg-zinc-950/90 px-2.5 py-1 text-[11px] font-semibold text-emerald-400 backdrop-blur-sm">
              <span className="h-1.5 w-1.5 rounded-full bg-emerald-400" />
              {t("stock.inStock")}
            </span>
          ) : (
            <span className="inline-flex items-center gap-1 rounded-full border border-red-500/35 bg-zinc-950/95 px-2.5 py-1 text-[11px] font-semibold text-red-400 backdrop-blur-sm">
              {t("stock.soldOut")}
            </span>
          )}
        </div>

        {/* Top-End Savings / Featured Badge */}
        <div className="pointer-events-none absolute end-3 top-3 flex flex-col items-end gap-1.5">
          {savingsPercent > 0 && (
            <span className="rounded-full border border-amber-500/40 bg-zinc-950/90 px-2.5 py-1 text-[11px] font-bold text-amber-400 backdrop-blur-sm">
              -{savingsPercent}%
            </span>
          )}
          {product.featured && (
            <span className="inline-flex h-6 w-6 items-center justify-center rounded-full border border-amber-500/35 bg-zinc-950/90 text-amber-400 backdrop-blur-sm">
              <Sparkles className="h-3 w-3" />
            </span>
          )}
        </div>

        {/* Subtle Quick-View Hover Pill */}
        <button
          type="button"
          onClick={() => onQuickView(product)}
          className="absolute bottom-3 end-3 inline-flex items-center gap-1.5 rounded-lg border border-zinc-700/80 bg-zinc-950/90 px-2.5 py-1.5 text-[11px] font-medium text-zinc-200 opacity-0 backdrop-blur-sm transition group-hover:opacity-100 hover:border-emerald-500/60 hover:text-emerald-300 focus:opacity-100"
        >
          <Eye className="h-3.5 w-3.5" />
          <span>{t("common.viewDetails")}</span>
        </button>
      </div>

      {/* Card Body */}
      <div className="flex flex-1 flex-col p-4">
        {/* Category Tag + SKU */}
        <div className="flex items-center justify-between gap-2 text-[11px]">
          <span className="inline-flex items-center gap-1 truncate rounded-md bg-zinc-800/80 px-2 py-0.5 font-medium text-zinc-300">
            <Tag className="h-3 w-3 shrink-0 text-emerald-400" />
            <span className="truncate">{categoryName}</span>
          </span>
          {product.sku && (
            <span className="shrink-0 font-mono text-[10px] text-zinc-500">
              {product.sku}
            </span>
          )}
        </div>

        {/* Localized Product Title (max 2 lines) */}
        <button
          type="button"
          onClick={() => onQuickView(product)}
          className="mt-2.5 text-start focus:outline-none"
        >
          <h3 className="line-clamp-2 min-h-[2.5rem] text-sm font-semibold leading-snug text-zinc-50 transition group-hover:text-emerald-300">
            {productName}
          </h3>
        </button>

        {/* Compatible Models Subtitle */}
        {product.compatibleModels && (
          <div className="mt-2 flex items-center gap-1.5 rounded-lg border border-zinc-800/90 bg-zinc-950/70 px-2.5 py-1.5 text-[11px] text-zinc-400">
            <Smartphone className="h-3.5 w-3.5 shrink-0 text-zinc-500" />
            <span className="truncate">{product.compatibleModels}</span>
          </div>
        )}

        {/* Dual Pricing Box */}
        <div className="mt-auto space-y-2 pt-3.5">
          {/* Retail Price Row */}
          <div className="flex items-baseline justify-between rounded-xl border border-zinc-800 bg-zinc-950/80 px-3 py-2">
            <span className="text-xs font-medium text-zinc-400">
              {t("pricing.retailLabel")}
            </span>
            <span
              className={`text-base font-bold tracking-tight ${
                isWholesaleActive
                  ? "text-zinc-500 line-through decoration-zinc-500/70"
                  : "text-zinc-50"
              }`}
            >
              {formatPrice(product.retailPrice, currencySymbol)}
            </span>
          </div>

          {/* Wholesale Tier Highlight Strip */}
          <button
            type="button"
            disabled={!product.inStock}
            onClick={() =>
              setQuantity((q) =>
                q < product.minWholesaleQty ? product.minWholesaleQty : q
              )
            }
            title={t("pricing.minQtyBadge", { qty: product.minWholesaleQty })}
            className={`flex w-full items-center justify-between gap-2 rounded-xl border px-3 py-2 text-start transition disabled:cursor-not-allowed ${
              isWholesaleActive
                ? "border-emerald-500/50 bg-emerald-500/15"
                : "border-amber-500/35 bg-amber-500/10 hover:border-amber-400/60 hover:bg-amber-500/15"
            }`}
          >
            <div className="flex min-w-0 items-center gap-1.5">
              {isWholesaleActive && (
                <CheckCircle2 className="h-3.5 w-3.5 shrink-0 text-emerald-400" />
              )}
              <span
                className={`truncate text-[11px] font-semibold ${
                  isWholesaleActive ? "text-emerald-300" : "text-amber-300"
                }`}
              >
                {t("pricing.minQtyBadge", { qty: product.minWholesaleQty })}
              </span>
            </div>
            <span
              className={`shrink-0 text-base font-extrabold tracking-tight ${
                isWholesaleActive ? "text-emerald-400" : "text-amber-400"
              }`}
            >
              {formatPrice(product.wholesalePrice, currencySymbol)}
            </span>
          </button>

          {/* Quantity Stepper + Add to Cart */}
          <div className="flex items-center gap-2 pt-1">
            <div
              className={`flex h-10 items-center rounded-xl border border-zinc-800 bg-zinc-950 ${
                !product.inStock ? "opacity-50" : ""
              }`}
            >
              <button
                type="button"
                disabled={!product.inStock || quantity <= 1}
                onClick={decrement}
                aria-label="-"
                className="flex h-full w-8 items-center justify-center text-zinc-400 transition hover:text-zinc-100 disabled:cursor-not-allowed disabled:opacity-40"
              >
                <Minus className="h-3.5 w-3.5" />
              </button>
              <input
                type="number"
                min={1}
                max={999}
                disabled={!product.inStock}
                value={quantity}
                aria-label={t("cart.quantity")}
                onChange={(e) => {
                  const next = Number.parseInt(e.target.value, 10);
                  setQuantity(Number.isFinite(next) && next >= 1 ? Math.min(999, next) : 1);
                }}
                className="w-10 bg-transparent text-center text-xs font-semibold text-zinc-100 focus:outline-none [appearance:textfield] [&::-webkit-inner-spin-button]:appearance-none [&::-webkit-outer-spin-button]:appearance-none"
              />
              <button
                type="button"
                disabled={!product.inStock}
                onClick={increment}
                aria-label="+"
                className="flex h-full w-8 items-center justify-center text-zinc-400 transition hover:text-zinc-100 disabled:cursor-not-allowed disabled:opacity-40"
              >
                <Plus className="h-3.5 w-3.5" />
              </button>
            </div>

            <button
              type="button"
              disabled={!product.inStock}
              onClick={handleAddClick}
              className={`flex h-10 flex-1 items-center justify-center gap-1.5 rounded-xl px-3 text-xs font-bold shadow-sm transition disabled:cursor-not-allowed disabled:bg-zinc-800 disabled:text-zinc-500 disabled:shadow-none ${
                justAdded
                  ? "bg-emerald-400 text-zinc-950 shadow-emerald-400/30"
                  : "bg-emerald-500 text-zinc-950 shadow-emerald-500/20 hover:bg-emerald-400"
              }`}
            >
              {justAdded ? (
                <>
                  <Check className="h-3.5 w-3.5 shrink-0" />
                  <span className="truncate">{t("cart.addedToCart")}</span>
                </>
              ) : (
                <>
                  <ShoppingCart className="h-3.5 w-3.5 shrink-0" />
                  <span className="truncate">
                    {product.inStock ? t("stock.addToCart") : t("stock.soldOut")}
                  </span>
                </>
              )}
            </button>
          </div>
        </div>
      </div>
    </article>
  );
}
