"use client";

import { useEffect, useRef, useState } from "react";
import {
  ChevronDown,
  ChevronUp,
  ImagePlus,
  Loader2,
  Sparkles,
  Upload,
  X,
} from "lucide-react";
import { useLanguage } from "@/context/LanguageContext";
import type { StorefrontCategory, StorefrontProduct } from "@/types/catalog";

interface ProductFormModalProps {
  product: StorefrontProduct | null;
  categories: StorefrontCategory[];
  currencySymbol: string;
  onClose: () => void;
  onSaved: (saved: StorefrontProduct, isEdit: boolean) => void;
}

const DEFAULT_IMAGE = "/images/products/placeholder.svg";

export function ProductFormModal({
  product,
  categories,
  currencySymbol,
  onClose,
  onSaved,
}: ProductFormModalProps) {
  const { t, getLocalizedField } = useLanguage();
  const isEdit = Boolean(product);
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  const [nameTr, setNameTr] = useState(product?.nameTr ?? "");
  const [nameAr, setNameAr] = useState(product?.nameAr ?? "");
  const [nameEn, setNameEn] = useState(product?.nameEn ?? "");
  const [descriptionTr, setDescriptionTr] = useState(product?.descriptionTr ?? "");
  const [descriptionAr, setDescriptionAr] = useState(product?.descriptionAr ?? "");
  const [descriptionEn, setDescriptionEn] = useState(product?.descriptionEn ?? "");
  const [showDescriptions, setShowDescriptions] = useState(
    Boolean(product?.descriptionTr || product?.descriptionAr || product?.descriptionEn)
  );
  const [categoryId, setCategoryId] = useState(
    product?.categoryId ?? categories[0]?.id ?? ""
  );
  const [sku, setSku] = useState(product?.sku ?? "");
  const [compatibleModels, setCompatibleModels] = useState(
    product?.compatibleModels ?? ""
  );
  const [imageUrl, setImageUrl] = useState(product?.imageUrl ?? DEFAULT_IMAGE);
  const [retailPrice, setRetailPrice] = useState(
    product ? String(product.retailPrice) : ""
  );
  const [wholesalePrice, setWholesalePrice] = useState(
    product ? String(product.wholesalePrice) : ""
  );
  const [minWholesaleQty, setMinWholesaleQty] = useState(
    product ? String(product.minWholesaleQty) : "5"
  );
  const [inStock, setInStock] = useState(product?.inStock ?? true);
  const [featured, setFeatured] = useState(product?.featured ?? false);

  const [isUploading, setIsUploading] = useState(false);
  const [isSaving, setIsSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") onClose();
    };
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [onClose]);

  const parsedRetail = Number(retailPrice);
  const parsedWholesale = Number(wholesalePrice);
  const discountPct =
    Number.isFinite(parsedRetail) &&
    Number.isFinite(parsedWholesale) &&
    parsedRetail > 0 &&
    parsedWholesale < parsedRetail
      ? Math.round(((parsedRetail - parsedWholesale) / parsedRetail) * 100)
      : 0;

  const handleFileChange = async (
    event: React.ChangeEvent<HTMLInputElement>
  ) => {
    const file = event.target.files?.[0];
    if (!file) return;

    setError(null);
    setIsUploading(true);
    try {
      const formData = new FormData();
      formData.append("file", file);

      const response = await fetch("/api/upload", {
        method: "POST",
        body: formData,
      });

      const body = (await response.json().catch(() => null)) as {
        url?: string;
        error?: string;
      } | null;

      if (!response.ok || !body?.url) {
        throw new Error(body?.error || "Image upload failed.");
      }

      setImageUrl(body.url);
    } catch (uploadError) {
      setError(
        uploadError instanceof Error
          ? uploadError.message
          : "Image upload failed."
      );
    } finally {
      setIsUploading(false);
      if (fileInputRef.current) {
        fileInputRef.current.value = "";
      }
    }
  };

  const handleSubmit = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setError(null);

    if (!nameTr.trim()) {
      setError("Turkish product name (nameTr) is required.");
      return;
    }
    if (!categoryId) {
      setError("Please select a category.");
      return;
    }
    const rPrice = Number(retailPrice);
    const wPrice = Number(wholesalePrice);
    const minQty = Number.parseInt(minWholesaleQty, 10);

    if (!Number.isFinite(rPrice) || rPrice < 0) {
      setError("Retail price must be a valid non-negative number.");
      return;
    }
    if (!Number.isFinite(wPrice) || wPrice < 0) {
      setError("Wholesale price must be a valid non-negative number.");
      return;
    }
    if (!Number.isInteger(minQty) || minQty < 1) {
      setError("Min wholesale quantity must be an integer >= 1.");
      return;
    }

    setIsSaving(true);
    try {
      const payload = {
        nameTr: nameTr.trim(),
        nameAr: nameAr.trim() || null,
        nameEn: nameEn.trim() || null,
        descriptionTr: descriptionTr.trim() || null,
        descriptionAr: descriptionAr.trim() || null,
        descriptionEn: descriptionEn.trim() || null,
        categoryId,
        sku: sku.trim() || null,
        compatibleModels: compatibleModels.trim() || null,
        imageUrl: imageUrl.trim() || DEFAULT_IMAGE,
        retailPrice: rPrice,
        wholesalePrice: wPrice,
        minWholesaleQty: minQty,
        inStock,
        featured,
      };

      const url = isEdit ? `/api/products/${product!.id}` : "/api/products";
      const method = isEdit ? "PATCH" : "POST";

      const response = await fetch(url, {
        method,
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });

      const body = (await response.json().catch(() => null)) as
        | (StorefrontProduct & { error?: string; details?: string[] })
        | null;

      if (!response.ok || !body?.id) {
        const message =
          body?.details?.join(" ") || body?.error || "Failed to save product.";
        throw new Error(message);
      }

      onSaved(body, isEdit);
    } catch (saveError) {
      setError(
        saveError instanceof Error
          ? saveError.message
          : "Failed to save product."
      );
    } finally {
      setIsSaving(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 p-4 backdrop-blur-sm"
      role="dialog"
      aria-modal="true"
      aria-label={isEdit ? t("admin.editProduct") : t("admin.addProduct")}
      onClick={onClose}
    >
      <div
        className="flex max-h-[92vh] w-full max-w-3xl flex-col overflow-hidden rounded-2xl border border-zinc-800 bg-zinc-950 shadow-2xl"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Modal Header */}
        <div className="flex items-center justify-between border-b border-zinc-800 px-5 py-4">
          <h2 className="text-base font-bold text-zinc-50">
            {isEdit ? t("admin.editProduct") : t("admin.addProduct")}
          </h2>
          <button
            type="button"
            onClick={onClose}
            aria-label={t("nav.close")}
            className="flex h-8 w-8 items-center justify-center rounded-lg border border-zinc-800 bg-zinc-900 text-zinc-400 transition hover:text-zinc-50"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        {/* Form Body */}
        <form
          onSubmit={handleSubmit}
          className="flex-1 space-y-5 overflow-y-auto p-5"
        >
          {/* Image Upload & Preview Section */}
          <div className="flex flex-col gap-4 rounded-2xl border border-zinc-800 bg-zinc-900/70 p-4 sm:flex-row sm:items-center">
            <div className="relative h-24 w-24 shrink-0 overflow-hidden rounded-xl border border-zinc-800 bg-zinc-950">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                src={imageUrl || DEFAULT_IMAGE}
                alt="Preview"
                className="h-full w-full object-cover"
              />
              {isUploading && (
                <div className="absolute inset-0 flex items-center justify-center bg-zinc-950/80">
                  <Loader2 className="h-5 w-5 animate-spin text-emerald-400" />
                </div>
              )}
            </div>

            <div className="min-w-0 flex-1 space-y-2.5">
              <div className="flex flex-wrap items-center gap-2">
                <input
                  ref={fileInputRef}
                  type="file"
                  accept="image/jpeg,image/png,image/webp,image/avif"
                  onChange={handleFileChange}
                  className="hidden"
                />
                <button
                  type="button"
                  disabled={isUploading}
                  onClick={() => fileInputRef.current?.click()}
                  className="inline-flex items-center gap-2 rounded-xl border border-emerald-500/40 bg-emerald-500/15 px-3.5 py-2 text-xs font-semibold text-emerald-300 transition hover:bg-emerald-500/25 disabled:opacity-60"
                >
                  {isUploading ? (
                    <Loader2 className="h-3.5 w-3.5 animate-spin" />
                  ) : (
                    <Upload className="h-3.5 w-3.5" />
                  )}
                  <span>{t("admin.uploadImage")}</span>
                </button>
                <span className="text-[11px] text-zinc-500">
                  JPG, PNG, WEBP, AVIF • Max 5MB
                </span>
              </div>

              <div className="relative">
                <ImagePlus className="pointer-events-none absolute start-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-zinc-500" />
                <input
                  type="text"
                  value={imageUrl}
                  onChange={(e) => setImageUrl(e.target.value)}
                  placeholder="/uploads/... or https://..."
                  aria-label={t("admin.imageUrl")}
                  className="w-full rounded-xl border border-zinc-800 bg-zinc-950 py-2 ps-9 pe-3 text-xs text-zinc-200 placeholder:text-zinc-500 focus:border-emerald-500/60 focus:outline-none"
                />
              </div>
            </div>
          </div>

          {/* Multi-language Names */}
          <div className="space-y-3">
            <div className="flex items-center justify-between">
              <p className="text-xs font-semibold uppercase tracking-wide text-zinc-400">
                Multi-Language Product Names
              </p>
              <span className="text-[11px] text-zinc-500">
                {t("admin.fallbackNotice")}
              </span>
            </div>

            <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
              <div>
                <label className="mb-1 block text-xs font-medium text-zinc-300">
                  {t("admin.turkishPrimary")} *
                </label>
                <input
                  type="text"
                  required
                  value={nameTr}
                  onChange={(e) => setNameTr(e.target.value)}
                  placeholder="MagSafe Şeffaf Kılıf"
                  className="w-full rounded-xl border border-zinc-800 bg-zinc-900 px-3 py-2.5 text-xs text-zinc-100 placeholder:text-zinc-500 focus:border-emerald-500/60 focus:outline-none"
                />
              </div>

              <div>
                <label className="mb-1 block text-xs font-medium text-zinc-300">
                  {t("admin.arabicOptional")}
                </label>
                <input
                  type="text"
                  dir="rtl"
                  value={nameAr}
                  onChange={(e) => setNameAr(e.target.value)}
                  placeholder="كفر ماج سيف شفاف"
                  className="w-full rounded-xl border border-zinc-800 bg-zinc-900 px-3 py-2.5 text-xs text-zinc-100 placeholder:text-zinc-500 focus:border-emerald-500/60 focus:outline-none"
                />
              </div>

              <div>
                <label className="mb-1 block text-xs font-medium text-zinc-300">
                  {t("admin.englishOptional")}
                </label>
                <input
                  type="text"
                  value={nameEn}
                  onChange={(e) => setNameEn(e.target.value)}
                  placeholder="MagSafe Clear Case"
                  className="w-full rounded-xl border border-zinc-800 bg-zinc-900 px-3 py-2.5 text-xs text-zinc-100 placeholder:text-zinc-500 focus:border-emerald-500/60 focus:outline-none"
                />
              </div>
            </div>
          </div>

          {/* Category, SKU, Compatible Models */}
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
            <div>
              <label className="mb-1 block text-xs font-medium text-zinc-300">
                {t("nav.categories")} *
              </label>
              <select
                required
                value={categoryId}
                onChange={(e) => setCategoryId(e.target.value)}
                className="w-full rounded-xl border border-zinc-800 bg-zinc-900 px-3 py-2.5 text-xs text-zinc-100 focus:border-emerald-500/60 focus:outline-none"
              >
                {categories.map((cat) => (
                  <option key={cat.id} value={cat.id}>
                    {getLocalizedField(cat, "name")} ({cat.nameTr})
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="mb-1 block text-xs font-medium text-zinc-300">
                {t("admin.sku")}
              </label>
              <input
                type="text"
                value={sku}
                onChange={(e) => setSku(e.target.value)}
                placeholder="ETW-CS-15PM"
                className="w-full rounded-xl border border-zinc-800 bg-zinc-900 px-3 py-2.5 font-mono text-xs text-zinc-100 placeholder:text-zinc-500 focus:border-emerald-500/60 focus:outline-none"
              />
            </div>

            <div>
              <label className="mb-1 block text-xs font-medium text-zinc-300">
                {t("admin.compatibleModels")}
              </label>
              <input
                type="text"
                value={compatibleModels}
                onChange={(e) => setCompatibleModels(e.target.value)}
                placeholder="iPhone 15 Pro, S24 Ultra"
                className="w-full rounded-xl border border-zinc-800 bg-zinc-900 px-3 py-2.5 text-xs text-zinc-100 placeholder:text-zinc-500 focus:border-emerald-500/60 focus:outline-none"
              />
            </div>
          </div>

          {/* Dual Pricing Box */}
          <div className="rounded-2xl border border-zinc-800 bg-zinc-900/70 p-4 space-y-3">
            <div className="flex items-center justify-between">
              <p className="text-xs font-semibold uppercase tracking-wide text-amber-400">
                {t("pricing.retailLabel")} &amp; {t("pricing.wholesaleLabel")}
              </p>
              {discountPct > 0 && (
                <span className="rounded-full border border-amber-500/35 bg-amber-500/10 px-2.5 py-0.5 text-[11px] font-bold text-amber-400">
                  -{discountPct}% Wholesale Margin
                </span>
              )}
            </div>

            <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
              <div>
                <label className="mb-1 block text-xs font-medium text-zinc-300">
                  {t("admin.retailPrice")} ({currencySymbol}) *
                </label>
                <input
                  type="number"
                  step="0.01"
                  min="0"
                  required
                  value={retailPrice}
                  onChange={(e) => setRetailPrice(e.target.value)}
                  placeholder="240"
                  className="w-full rounded-xl border border-zinc-800 bg-zinc-950 px-3 py-2.5 text-sm font-semibold text-zinc-100 focus:border-emerald-500/60 focus:outline-none"
                />
              </div>

              <div>
                <label className="mb-1 block text-xs font-medium text-amber-300">
                  {t("admin.wholesalePrice")} ({currencySymbol}) *
                </label>
                <input
                  type="number"
                  step="0.01"
                  min="0"
                  required
                  value={wholesalePrice}
                  onChange={(e) => setWholesalePrice(e.target.value)}
                  placeholder="135"
                  className="w-full rounded-xl border border-amber-500/35 bg-zinc-950 px-3 py-2.5 text-sm font-semibold text-amber-300 focus:border-amber-400 focus:outline-none"
                />
              </div>

              <div>
                <label className="mb-1 block text-xs font-medium text-zinc-300">
                  {t("admin.minWholesaleQty")} *
                </label>
                <input
                  type="number"
                  step="1"
                  min="1"
                  required
                  value={minWholesaleQty}
                  onChange={(e) => setMinWholesaleQty(e.target.value)}
                  placeholder="5"
                  className="w-full rounded-xl border border-zinc-800 bg-zinc-950 px-3 py-2.5 text-sm font-semibold text-zinc-100 focus:border-emerald-500/60 focus:outline-none"
                />
              </div>
            </div>
          </div>

          {/* Toggles: In Stock + Featured */}
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <label className="flex cursor-pointer items-center justify-between rounded-xl border border-zinc-800 bg-zinc-900 px-4 py-3">
              <div>
                <span className="block text-xs font-semibold text-zinc-100">
                  {t("admin.stockStatus")}
                </span>
                <span className="text-[11px] text-zinc-400">
                  {inStock ? t("stock.inStock") : t("stock.soldOut")}
                </span>
              </div>
              <button
                type="button"
                role="switch"
                aria-checked={inStock}
                onClick={() => setInStock((prev) => !prev)}
                className={`relative inline-flex h-6 w-11 items-center rounded-full transition ${
                  inStock ? "bg-emerald-500" : "bg-zinc-700"
                }`}
              >
                <span
                  className={`inline-block h-4 w-4 transform rounded-full bg-zinc-950 transition ${
                    inStock ? "translate-x-6 rtl:-translate-x-6" : "translate-x-1 rtl:-translate-x-1"
                  }`}
                />
              </button>
            </label>

            <label className="flex cursor-pointer items-center justify-between rounded-xl border border-zinc-800 bg-zinc-900 px-4 py-3">
              <div className="flex items-center gap-2">
                <Sparkles className="h-4 w-4 text-amber-400" />
                <div>
                  <span className="block text-xs font-semibold text-zinc-100">
                    {t("admin.toggleFeatured")}
                  </span>
                  <span className="text-[11px] text-zinc-400">
                    {t("stock.featured")}
                  </span>
                </div>
              </div>
              <button
                type="button"
                role="switch"
                aria-checked={featured}
                onClick={() => setFeatured((prev) => !prev)}
                className={`relative inline-flex h-6 w-11 items-center rounded-full transition ${
                  featured ? "bg-amber-500" : "bg-zinc-700"
                }`}
              >
                <span
                  className={`inline-block h-4 w-4 transform rounded-full bg-zinc-950 transition ${
                    featured ? "translate-x-6 rtl:-translate-x-6" : "translate-x-1 rtl:-translate-x-1"
                  }`}
                />
              </button>
            </label>
          </div>

          {/* Collapsible Optional Descriptions */}
          <div className="rounded-xl border border-zinc-800 bg-zinc-900/50">
            <button
              type="button"
              onClick={() => setShowDescriptions((prev) => !prev)}
              className="flex w-full items-center justify-between px-4 py-3 text-xs font-semibold text-zinc-300 transition hover:text-zinc-50"
            >
              <span>Descriptions (TR / AR / EN — Optional)</span>
              {showDescriptions ? (
                <ChevronUp className="h-4 w-4" />
              ) : (
                <ChevronDown className="h-4 w-4" />
              )}
            </button>

            {showDescriptions && (
              <div className="grid grid-cols-1 gap-3 border-t border-zinc-800 p-4 sm:grid-cols-3">
                <div>
                  <label className="mb-1 block text-[11px] font-medium text-zinc-400">
                    Description (TR)
                  </label>
                  <textarea
                    rows={3}
                    value={descriptionTr}
                    onChange={(e) => setDescriptionTr(e.target.value)}
                    className="w-full resize-none rounded-xl border border-zinc-800 bg-zinc-950 p-2.5 text-xs text-zinc-100 focus:border-emerald-500/60 focus:outline-none"
                  />
                </div>
                <div>
                  <label className="mb-1 block text-[11px] font-medium text-zinc-400">
                    Description (AR)
                  </label>
                  <textarea
                    rows={3}
                    dir="rtl"
                    value={descriptionAr}
                    onChange={(e) => setDescriptionAr(e.target.value)}
                    className="w-full resize-none rounded-xl border border-zinc-800 bg-zinc-950 p-2.5 text-xs text-zinc-100 focus:border-emerald-500/60 focus:outline-none"
                  />
                </div>
                <div>
                  <label className="mb-1 block text-[11px] font-medium text-zinc-400">
                    Description (EN)
                  </label>
                  <textarea
                    rows={3}
                    value={descriptionEn}
                    onChange={(e) => setDescriptionEn(e.target.value)}
                    className="w-full resize-none rounded-xl border border-zinc-800 bg-zinc-950 p-2.5 text-xs text-zinc-100 focus:border-emerald-500/60 focus:outline-none"
                  />
                </div>
              </div>
            )}
          </div>

          {error && (
            <div
              role="alert"
              className="rounded-xl border border-red-500/35 bg-red-500/10 px-3.5 py-2.5 text-xs font-medium text-red-300"
            >
              {error}
            </div>
          )}

          {/* Footer Buttons */}
          <div className="flex items-center justify-end gap-2.5 border-t border-zinc-800 pt-4">
            <button
              type="button"
              onClick={onClose}
              className="rounded-xl border border-zinc-800 bg-zinc-900 px-4 py-2.5 text-xs font-semibold text-zinc-300 transition hover:border-zinc-700 hover:text-zinc-50"
            >
              {t("admin.cancel")}
            </button>
            <button
              type="submit"
              disabled={isSaving || isUploading}
              className="inline-flex items-center gap-2 rounded-xl bg-emerald-500 px-5 py-2.5 text-xs font-bold text-zinc-950 shadow-sm shadow-emerald-500/20 transition hover:bg-emerald-400 disabled:opacity-60"
            >
              {isSaving && <Loader2 className="h-3.5 w-3.5 animate-spin" />}
              <span>{t("admin.saveChanges")}</span>
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
