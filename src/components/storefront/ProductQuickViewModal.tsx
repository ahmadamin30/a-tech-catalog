"use client";

import { useEffect, useState } from "react";
import {
  BadgePercent,
  CheckCircle2,
  Minus,
  Plus,
  ShoppingCart,
  Smartphone,
  Tag,
  X,
} from "lucide-react";
import { useLanguage } from "@/context/LanguageContext";
import type { StorefrontProduct } from "@/types/catalog";

interface ProductQuickViewModalProps {
  product: StorefrontProduct | null;
  currencySymbol: string;
  onClose: () => void;
  onAddToCartPlaceholder: (product: StorefrontProduct, quantity: number) => void;
}

export function ProductQuickViewModal({
  product,
  currencySymbol,
  onClose,
  onAddToCartPlaceholder,
}: ProductQuickViewModalProps) {
  const { t, getLocalizedField, formatPrice } = useLanguage();
  const [quantity, setQuantity] = useState(1);

  useEffect(() => {
    if (!product) return;
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") onClose();
    };
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [product, onClose]);

  if (!product) return null;

  const productName = getLocalizedField(product, "name");
  const productDescription = getLocalizedField(product, "description");
  const categoryName = getLocalizedField(product.category, "name");

  const models = product.compatibleModels
    ? product.compatibleModels
        .split(",")
        .map((m) => m.trim())
        .filter(Boolean)
    : [];

  const isWholesaleActive = quantity >= product.minWholesaleQty;
  const activeUnitPrice = isWholesaleActive
    ? product.wholesalePrice
    : product.retailPrice;
  const subtotal = activeUnitPrice * quantity;
  const unitSavings = Math.max(0, product.retailPrice - product.wholesalePrice);
  const totalSavings = isWholesaleActive ? unitSavings * quantity : 0;
  const savingsPercent =
    product.retailPrice > 0 && unitSavings > 0
      ? Math.round((unitSavings / product.retailPrice) * 100)
      : 0;
  const remainingForWholesale = Math.max(0, product.minWholesaleQty - quantity);

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 p-4 backdrop-blur-sm"
      role="dialog"
      aria-modal="true"
      aria-label={productName}
      onClick={onClose}
    >
      <div
        className="relative grid max-h-[90vh] w-full max-w-4xl grid-cols-1 overflow-y-auto rounded-2xl border border-zinc-800 bg-zinc-950 shadow-2xl md:grid-cols-2 md:overflow-hidden"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Close Button */}
        <button
          type="button"
          onClick={onClose}
          aria-label={t("nav.close")}
          className="absolute end-3 top-3 z-10 flex h-9 w-9 items-center justify-center rounded-xl border border-zinc-800 bg-zinc-950/90 text-zinc-400 backdrop-blur transition hover:border-zinc-700 hover:text-zinc-50"
        >
          <X className="h-4 w-4" />
        </button>

        {/* Left: Product Image */}
        <div className="relative aspect-square w-full border-b border-zinc-800 bg-zinc-900 md:aspect-auto md:h-full md:border-b-0 md:border-e">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            src={product.imageUrl || "/images/products/placeholder.svg"}
            alt={productName}
            className={`h-full w-full object-cover ${
              !product.inStock ? "opacity-50 grayscale" : ""
            }`}
          />

          <div className="absolute start-4 top-4 flex flex-wrap items-center gap-2">
            {product.inStock ? (
              <span className="inline-flex items-center gap-1.5 rounded-full border border-emerald-500/40 bg-zinc-950/90 px-3 py-1 text-xs font-semibold text-emerald-400">
                <span className="h-1.5 w-1.5 rounded-full bg-emerald-400" />
                {t("stock.inStock")}
              </span>
            ) : (
              <span className="rounded-full border border-red-500/40 bg-zinc-950/95 px-3 py-1 text-xs font-semibold text-red-400">
                {t("stock.soldOut")}
              </span>
            )}

            {savingsPercent > 0 && (
              <span className="rounded-full border border-amber-500/40 bg-zinc-950/90 px-3 py-1 text-xs font-bold text-amber-400">
                {t("pricing.savingsBadge", { percent: savingsPercent })}
              </span>
            )}
          </div>
        </div>

        {/* Right: Details & Dual Pricing Breakdown */}
        <div className="flex flex-col justify-between p-5 sm:p-6 md:max-h-[90vh] md:overflow-y-auto">
          <div className="space-y-4">
            {/* Category + SKU */}
            <div className="flex flex-wrap items-center gap-2 pe-8 text-xs">
              <span className="inline-flex items-center gap-1.5 rounded-lg border border-zinc-800 bg-zinc-900 px-2.5 py-1 font-medium text-zinc-200">
                <Tag className="h-3.5 w-3.5 text-emerald-400" />
                {categoryName}
              </span>
              {product.sku && (
                <span className="rounded-lg border border-zinc-800 bg-zinc-900 px-2.5 py-1 font-mono text-[11px] text-zinc-400">
                  {t("pricing.skuLabel")}: {product.sku}
                </span>
              )}
            </div>

            {/* Product Name */}
            <h2 className="text-xl font-bold leading-snug text-zinc-50 sm:text-2xl">
              {productName}
            </h2>

            {/* Full Description */}
            {productDescription && (
              <p className="text-sm leading-relaxed text-zinc-400">
                {productDescription}
              </p>
            )}

            {/* Compatible Models Chips */}
            {models.length > 0 && (
              <div className="space-y-2">
                <p className="flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wide text-zinc-400">
                  <Smartphone className="h-3.5 w-3.5 text-emerald-400" />
                  {t("search.compatibleWith")}
                </p>
                <div className="flex flex-wrap gap-1.5">
                  {models.map((model) => (
                    <span
                      key={model}
                      className="rounded-lg border border-zinc-800 bg-zinc-900 px-2.5 py-1 text-xs font-medium text-zinc-200"
                    >
                      {model}
                    </span>
                  ))}
                </div>
              </div>
            )}

            {/* Retail vs Wholesale Breakdown */}
            <div className="space-y-2.5 rounded-2xl border border-zinc-800 bg-zinc-900/80 p-4">
              <div className="grid grid-cols-2 gap-3">
                <div
                  className={`rounded-xl border p-3 ${
                    !isWholesaleActive
                      ? "border-emerald-500/40 bg-zinc-950"
                      : "border-zinc-800 bg-zinc-950/60 opacity-70"
                  }`}
                >
                  <p className="text-xs text-zinc-400">
                    {t("pricing.retailUnit")}
                  </p>
                  <p className="mt-1 text-lg font-bold text-zinc-50">
                    {formatPrice(product.retailPrice, currencySymbol)}
                  </p>
                  <p className="text-[11px] text-zinc-500">
                    1–{Math.max(1, product.minWholesaleQty - 1)}{" "}
                    {t("common.pieces")}
                  </p>
                </div>

                <button
                  type="button"
                  disabled={!product.inStock}
                  onClick={() => setQuantity(product.minWholesaleQty)}
                  className={`rounded-xl border p-3 text-start transition disabled:cursor-not-allowed ${
                    isWholesaleActive
                      ? "border-emerald-500/60 bg-emerald-500/15"
                      : "border-amber-500/35 bg-amber-500/10 hover:border-amber-400/60"
                  }`}
                >
                  <p
                    className={`text-xs font-semibold ${
                      isWholesaleActive ? "text-emerald-300" : "text-amber-300"
                    }`}
                  >
                    {t("pricing.wholesaleUnit")}
                  </p>
                  <p
                    className={`mt-1 text-lg font-extrabold ${
                      isWholesaleActive ? "text-emerald-400" : "text-amber-400"
                    }`}
                  >
                    {formatPrice(product.wholesalePrice, currencySymbol)}
                  </p>
                  <p className="text-[11px] text-zinc-300">
                    {t("pricing.minQtyRequirement", {
                      qty: product.minWholesaleQty,
                    })}
                  </p>
                </button>
              </div>

              {/* Savings Alert Banner */}
              {isWholesaleActive ? (
                <div className="flex items-center justify-between gap-2 rounded-xl border border-emerald-500/35 bg-emerald-500/10 px-3 py-2 text-xs text-emerald-300">
                  <span className="flex items-center gap-1.5 font-semibold">
                    <CheckCircle2 className="h-4 w-4 shrink-0 text-emerald-400" />
                    {t("pricing.unlockedWholesale")}
                  </span>
                  {totalSavings > 0 && (
                    <span className="font-bold text-emerald-400">
                      {t("pricing.youSave", {
                        amount: formatPrice(totalSavings, currencySymbol),
                      })}
                    </span>
                  )}
                </div>
              ) : (
                <div className="flex items-center justify-between gap-2 rounded-xl border border-amber-500/25 bg-amber-500/5 px-3 py-2 text-xs text-amber-300">
                  <span className="flex items-center gap-1.5">
                    <BadgePercent className="h-4 w-4 shrink-0 text-amber-400" />
                    {t("pricing.addMoreForWholesale", {
                      remaining: remainingForWholesale,
                    })}
                  </span>
                  {unitSavings > 0 && (
                    <span className="shrink-0 font-semibold text-amber-400">
                      -{formatPrice(unitSavings, currencySymbol)}{" "}
                      {t("pricing.perUnit")}
                    </span>
                  )}
                </div>
              )}

              {/* Subtotal Row */}
              <div className="flex items-center justify-between border-t border-zinc-800 pt-2.5 text-sm">
                <span className="text-zinc-400">
                  {t("cart.subtotal")} ({quantity} {t("common.pieces")})
                </span>
                <span className="text-lg font-bold text-zinc-50">
                  {formatPrice(subtotal, currencySymbol)}
                </span>
              </div>
            </div>
          </div>

          {/* Bottom Action Bar */}
          <div className="mt-5 flex items-center gap-3 border-t border-zinc-800 pt-4">
            <div
              className={`flex h-11 items-center rounded-xl border border-zinc-800 bg-zinc-900 ${
                !product.inStock ? "opacity-50" : ""
              }`}
            >
              <button
                type="button"
                disabled={!product.inStock || quantity <= 1}
                onClick={() => setQuantity((q) => Math.max(1, q - 1))}
                aria-label="-"
                className="flex h-full w-10 items-center justify-center text-zinc-400 transition hover:text-zinc-100 disabled:opacity-40"
              >
                <Minus className="h-4 w-4" />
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
                className="w-12 bg-transparent text-center text-sm font-bold text-zinc-50 focus:outline-none [appearance:textfield] [&::-webkit-inner-spin-button]:appearance-none [&::-webkit-outer-spin-button]:appearance-none"
              />
              <button
                type="button"
                disabled={!product.inStock}
                onClick={() => setQuantity((q) => Math.min(999, q + 1))}
                aria-label="+"
                className="flex h-full w-10 items-center justify-center text-zinc-400 transition hover:text-zinc-100 disabled:opacity-40"
              >
                <Plus className="h-4 w-4" />
              </button>
            </div>

            <button
              type="button"
              disabled={!product.inStock}
              onClick={() => {
                onAddToCartPlaceholder(product, quantity);
                onClose();
              }}
              className="flex h-11 flex-1 items-center justify-center gap-2 rounded-xl bg-emerald-500 px-4 text-sm font-bold text-zinc-950 shadow-sm shadow-emerald-500/20 transition hover:bg-emerald-400 disabled:cursor-not-allowed disabled:bg-zinc-800 disabled:text-zinc-500 disabled:shadow-none"
            >
              <ShoppingCart className="h-4 w-4" />
              <span>
                {product.inStock ? t("stock.addToCart") : t("stock.unavailable")}
              </span>
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
