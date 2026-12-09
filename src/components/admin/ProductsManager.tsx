"use client";

import { useMemo, useState } from "react";
import {
  Pencil,
  Plus,
  Search,
  Sparkles,
  Trash2,
  X,
} from "lucide-react";
import { useLanguage } from "@/context/LanguageContext";
import type { StorefrontCategory, StorefrontProduct } from "@/types/catalog";
import { ProductFormModal } from "./ProductFormModal";

interface ProductsManagerProps {
  products: StorefrontProduct[];
  categories: StorefrontCategory[];
  currencySymbol: string;
  onProductsChange: React.Dispatch<React.SetStateAction<StorefrontProduct[]>>;
  onRefreshCounts: () => void;
  onNotify: (message: string, variant?: "success" | "error") => void;
}

type StockFilter = "all" | "in_stock" | "sold_out";

export function ProductsManager({
  products,
  categories,
  currencySymbol,
  onProductsChange,
  onRefreshCounts,
  onNotify,
}: ProductsManagerProps) {
  const { t, getLocalizedField, formatPrice } = useLanguage();

  const [search, setSearch] = useState("");
  const [categoryFilter, setCategoryFilter] = useState("");
  const [stockFilter, setStockFilter] = useState<StockFilter>("all");
  const [modalOpen, setModalOpen] = useState(false);
  const [editingProduct, setEditingProduct] =
    useState<StorefrontProduct | null>(null);
  const [togglingIds, setTogglingIds] = useState<Record<string, boolean>>({});
  const [deletingId, setDeletingId] = useState<string | null>(null);

  const filteredProducts = useMemo(() => {
    const query = search.trim().toLocaleLowerCase("tr-TR");
    return products.filter((item) => {
      if (categoryFilter && item.categoryId !== categoryFilter) {
        return false;
      }
      if (stockFilter === "in_stock" && !item.inStock) {
        return false;
      }
      if (stockFilter === "sold_out" && item.inStock) {
        return false;
      }
      if (!query) return true;

      const haystack = [
        item.nameTr,
        item.nameAr,
        item.nameEn,
        item.sku,
        item.compatibleModels,
      ]
        .filter(Boolean)
        .join(" ")
        .toLocaleLowerCase("tr-TR");

      return haystack.includes(query);
    });
  }, [products, search, categoryFilter, stockFilter]);

  const handleToggleStock = async (product: StorefrontProduct) => {
    if (togglingIds[product.id]) return;

    const nextInStock = !product.inStock;
    setTogglingIds((prev) => ({ ...prev, [product.id]: true }));

    // Optimistic update
    onProductsChange((prev) =>
      prev.map((item) =>
        item.id === product.id ? { ...item, inStock: nextInStock } : item
      )
    );

    try {
      const response = await fetch(`/api/products/${product.id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ inStock: nextInStock }),
      });

      if (!response.ok) {
        throw new Error("Failed to toggle stock status.");
      }

      onNotify(
        `${product.nameTr}: ${nextInStock ? t("stock.inStock") : t("stock.soldOut")}`,
        "success"
      );
      onRefreshCounts();
    } catch {
      // Revert optimistic update on failure
      onProductsChange((prev) =>
        prev.map((item) =>
          item.id === product.id ? { ...item, inStock: product.inStock } : item
        )
      );
      onNotify("Could not update stock status.", "error");
    } finally {
      setTogglingIds((prev) => {
        const next = { ...prev };
        delete next[product.id];
        return next;
      });
    }
  };

  const handleDelete = async (product: StorefrontProduct) => {
    const confirmed = window.confirm(
      `${t("admin.deleteProduct")}: "${product.nameTr}"?`
    );
    if (!confirmed) return;

    setDeletingId(product.id);
    try {
      const response = await fetch(`/api/products/${product.id}`, {
        method: "DELETE",
      });
      if (!response.ok) {
        throw new Error("Failed to delete product.");
      }

      onProductsChange((prev) => prev.filter((item) => item.id !== product.id));
      onRefreshCounts();
      onNotify(`Deleted "${product.nameTr}".`, "success");
    } catch {
      onNotify("Failed to delete product.", "error");
    } finally {
      setDeletingId(null);
    }
  };

  const openAddModal = () => {
    setEditingProduct(null);
    setModalOpen(true);
  };

  const openEditModal = (product: StorefrontProduct) => {
    setEditingProduct(product);
    setModalOpen(true);
  };

  const handleSaved = (saved: StorefrontProduct, isEdit: boolean) => {
    onProductsChange((prev) => {
      if (isEdit) {
        return prev.map((item) => (item.id === saved.id ? saved : item));
      }
      return [saved, ...prev];
    });
    setModalOpen(false);
    setEditingProduct(null);
    onRefreshCounts();
    onNotify(
      isEdit ? `Updated "${saved.nameTr}".` : `Created "${saved.nameTr}".`,
      "success"
    );
  };

  return (
    <div className="space-y-4">
      {/* Top Toolbar */}
      <div className="flex flex-col gap-3 rounded-2xl border border-zinc-800 bg-zinc-900/70 p-4 lg:flex-row lg:items-center lg:justify-between">
        <div className="flex flex-1 flex-col gap-2.5 sm:flex-row sm:items-center">
          {/* Live Search */}
          <div className="relative flex-1">
            <Search className="pointer-events-none absolute start-3 top-1/2 h-4 w-4 -translate-y-1/2 text-zinc-500" />
            <input
              type="search"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder={t("admin.searchProducts")}
              className="w-full rounded-xl border border-zinc-800 bg-zinc-950 py-2.5 ps-9 pe-8 text-xs text-zinc-100 placeholder:text-zinc-500 focus:border-emerald-500/60 focus:outline-none"
            />
            {search && (
              <button
                type="button"
                onClick={() => setSearch("")}
                className="absolute end-2.5 top-1/2 -translate-y-1/2 rounded p-0.5 text-zinc-400 hover:text-zinc-100"
              >
                <X className="h-3.5 w-3.5" />
              </button>
            )}
          </div>

          {/* Category Dropdown */}
          <select
            value={categoryFilter}
            onChange={(e) => setCategoryFilter(e.target.value)}
            aria-label={t("nav.categories")}
            className="rounded-xl border border-zinc-800 bg-zinc-950 px-3 py-2.5 text-xs text-zinc-200 focus:border-emerald-500/60 focus:outline-none sm:w-48"
          >
            <option value="">{t("common.allCategories")}</option>
            {categories.map((cat) => (
              <option key={cat.id} value={cat.id}>
                {getLocalizedField(cat, "name")}
              </option>
            ))}
          </select>

          {/* Stock Status Filter */}
          <div className="inline-flex rounded-xl border border-zinc-800 bg-zinc-950 p-1">
            {(
              [
                { id: "all", label: t("search.filterAll") },
                { id: "in_stock", label: t("stock.inStock") },
                { id: "sold_out", label: t("stock.soldOut") },
              ] as const
            ).map((option) => (
              <button
                key={option.id}
                type="button"
                onClick={() => setStockFilter(option.id)}
                className={`rounded-lg px-2.5 py-1.5 text-[11px] font-semibold transition ${
                  stockFilter === option.id
                    ? "bg-zinc-800 text-zinc-50"
                    : "text-zinc-400 hover:text-zinc-200"
                }`}
              >
                {option.label}
              </button>
            ))}
          </div>
        </div>

        {/* + Add Product CTA */}
        <button
          type="button"
          onClick={openAddModal}
          disabled={categories.length === 0}
          className="inline-flex h-10 shrink-0 items-center justify-center gap-1.5 rounded-xl bg-emerald-500 px-4 text-xs font-bold text-zinc-950 shadow-sm shadow-emerald-500/20 transition hover:bg-emerald-400 disabled:opacity-50"
        >
          <Plus className="h-4 w-4" />
          <span>{t("admin.addProduct")}</span>
        </button>
      </div>

      {/* Desktop Table */}
      <div className="hidden overflow-hidden rounded-2xl border border-zinc-800 bg-zinc-900 md:block">
        <div className="overflow-x-auto">
          <table className="w-full text-start text-xs">
            <thead className="border-b border-zinc-800 bg-zinc-950/70 text-[11px] font-semibold uppercase tracking-wide text-zinc-400">
              <tr>
                <th className="px-4 py-3 text-start">{t("admin.products")}</th>
                <th className="px-4 py-3 text-start">{t("nav.categories")}</th>
                <th className="px-4 py-3 text-end">{t("pricing.retailLabel")}</th>
                <th className="px-4 py-3 text-end">{t("pricing.wholesaleLabel")}</th>
                <th className="px-4 py-3 text-center">{t("admin.stockStatus")}</th>
                <th className="px-4 py-3 text-end">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-zinc-800/80">
              {filteredProducts.length === 0 ? (
                <tr>
                  <td
                    colSpan={6}
                    className="px-4 py-12 text-center text-sm text-zinc-400"
                  >
                    {t("search.noResults")}
                  </td>
                </tr>
              ) : (
                filteredProducts.map((product) => (
                  <tr
                    key={product.id}
                    className="transition hover:bg-zinc-800/35"
                  >
                    <td className="px-4 py-3">
                      <div className="flex items-center gap-3">
                        <div className="h-12 w-12 shrink-0 overflow-hidden rounded-xl border border-zinc-800 bg-zinc-950">
                          {/* eslint-disable-next-line @next/next/no-img-element */}
                          <img
                            src={
                              product.imageUrl ||
                              "/images/products/placeholder.svg"
                            }
                            alt={product.nameTr}
                            className={`h-full w-full object-cover ${
                              !product.inStock ? "opacity-45 grayscale" : ""
                            }`}
                          />
                        </div>
                        <div className="min-w-0">
                          <div className="flex items-center gap-1.5">
                            <p className="truncate font-semibold text-zinc-100">
                              {product.nameTr}
                            </p>
                            {product.featured && (
                              <Sparkles className="h-3.5 w-3.5 shrink-0 text-amber-400" />
                            )}
                          </div>
                          {product.nameAr && (
                            <p
                              dir="rtl"
                              className="truncate text-[11px] text-zinc-400"
                            >
                              {product.nameAr}
                            </p>
                          )}
                          <div className="mt-0.5 flex items-center gap-2 text-[10px] text-zinc-500">
                            {product.sku && (
                              <span className="font-mono">{product.sku}</span>
                            )}
                            {product.compatibleModels && (
                              <span className="max-w-[220px] truncate">
                                • {product.compatibleModels}
                              </span>
                            )}
                          </div>
                        </div>
                      </div>
                    </td>

                    <td className="px-4 py-3">
                      <span className="inline-flex rounded-lg border border-zinc-800 bg-zinc-950 px-2.5 py-1 text-[11px] font-medium text-zinc-300">
                        {getLocalizedField(product.category, "name")}
                      </span>
                    </td>

                    <td className="px-4 py-3 text-end font-semibold text-zinc-100">
                      {formatPrice(product.retailPrice, currencySymbol)}
                    </td>

                    <td className="px-4 py-3 text-end">
                      <div className="inline-flex flex-col items-end">
                        <span className="font-bold text-amber-400">
                          {formatPrice(product.wholesalePrice, currencySymbol)}
                        </span>
                        <span className="mt-0.5 rounded bg-amber-500/10 px-1.5 py-0.5 text-[10px] font-semibold text-amber-300">
                          {product.minWholesaleQty}+ {t("common.pieces")}
                        </span>
                      </div>
                    </td>

                    <td className="px-4 py-3 text-center">
                      <div className="inline-flex items-center gap-2">
                        <button
                          type="button"
                          role="switch"
                          aria-checked={product.inStock}
                          disabled={Boolean(togglingIds[product.id])}
                          onClick={() => handleToggleStock(product)}
                          aria-label={t("admin.toggleStock")}
                          className={`relative inline-flex h-6 w-11 items-center rounded-full transition focus:outline-none focus:ring-2 focus:ring-emerald-500/30 disabled:opacity-60 ${
                            product.inStock ? "bg-emerald-500" : "bg-zinc-700"
                          }`}
                        >
                          <span
                            className={`inline-block h-4 w-4 transform rounded-full bg-zinc-950 transition ${
                              product.inStock
                                ? "translate-x-6 rtl:-translate-x-6"
                                : "translate-x-1 rtl:-translate-x-1"
                            }`}
                          />
                        </button>
                        <span
                          className={`min-w-[64px] text-start text-[11px] font-semibold ${
                            product.inStock ? "text-emerald-400" : "text-red-400"
                          }`}
                        >
                          {product.inStock
                            ? t("stock.inStock")
                            : t("stock.soldOut")}
                        </span>
                      </div>
                    </td>

                    <td className="px-4 py-3 text-end">
                      <div className="inline-flex items-center gap-1.5">
                        <button
                          type="button"
                          onClick={() => openEditModal(product)}
                          className="inline-flex items-center gap-1 rounded-lg border border-zinc-800 bg-zinc-950 px-2.5 py-1.5 text-[11px] font-semibold text-zinc-200 transition hover:border-emerald-500/50 hover:text-emerald-300"
                        >
                          <Pencil className="h-3 w-3" />
                          <span>{t("common.edit")}</span>
                        </button>
                        <button
                          type="button"
                          disabled={deletingId === product.id}
                          onClick={() => handleDelete(product)}
                          className="inline-flex items-center gap-1 rounded-lg border border-zinc-800 bg-zinc-950 px-2.5 py-1.5 text-[11px] font-semibold text-zinc-400 transition hover:border-red-500/40 hover:text-red-400 disabled:opacity-50"
                        >
                          <Trash2 className="h-3 w-3" />
                          <span>{t("common.delete")}</span>
                        </button>
                      </div>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* Mobile Cards */}
      <div className="space-y-3 md:hidden">
        {filteredProducts.length === 0 ? (
          <div className="rounded-2xl border border-zinc-800 bg-zinc-900 p-8 text-center text-xs text-zinc-400">
            {t("search.noResults")}
          </div>
        ) : (
          filteredProducts.map((product) => (
            <div
              key={product.id}
              className="rounded-2xl border border-zinc-800 bg-zinc-900 p-4 space-y-3"
            >
              <div className="flex items-start gap-3">
                <div className="h-14 w-14 shrink-0 overflow-hidden rounded-xl border border-zinc-800 bg-zinc-950">
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img
                    src={product.imageUrl || "/images/products/placeholder.svg"}
                    alt={product.nameTr}
                    className={`h-full w-full object-cover ${
                      !product.inStock ? "opacity-45 grayscale" : ""
                    }`}
                  />
                </div>
                <div className="min-w-0 flex-1">
                  <p className="text-sm font-semibold text-zinc-100">
                    {product.nameTr}
                  </p>
                  {product.nameAr && (
                    <p dir="rtl" className="text-xs text-zinc-400">
                      {product.nameAr}
                    </p>
                  )}
                  <div className="mt-1 flex flex-wrap items-center gap-1.5 text-[11px]">
                    <span className="rounded-md bg-zinc-950 px-2 py-0.5 text-zinc-300 ring-1 ring-zinc-800">
                      {getLocalizedField(product.category, "name")}
                    </span>
                    {product.sku && (
                      <span className="font-mono text-zinc-500">
                        {product.sku}
                      </span>
                    )}
                  </div>
                </div>
              </div>

              <div className="grid grid-cols-2 gap-2 text-xs">
                <div className="rounded-xl border border-zinc-800 bg-zinc-950 p-2.5">
                  <span className="block text-[10px] text-zinc-400">
                    {t("pricing.retailLabel")}
                  </span>
                  <span className="font-bold text-zinc-100">
                    {formatPrice(product.retailPrice, currencySymbol)}
                  </span>
                </div>
                <div className="rounded-xl border border-amber-500/30 bg-amber-500/10 p-2.5">
                  <span className="block text-[10px] text-amber-300">
                    {t("pricing.wholesaleLabel")} ({product.minWholesaleQty}+)
                  </span>
                  <span className="font-bold text-amber-400">
                    {formatPrice(product.wholesalePrice, currencySymbol)}
                  </span>
                </div>
              </div>

              <div className="flex items-center justify-between border-t border-zinc-800 pt-3">
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    role="switch"
                    aria-checked={product.inStock}
                    disabled={Boolean(togglingIds[product.id])}
                    onClick={() => handleToggleStock(product)}
                    className={`relative inline-flex h-6 w-11 items-center rounded-full transition ${
                      product.inStock ? "bg-emerald-500" : "bg-zinc-700"
                    }`}
                  >
                    <span
                      className={`inline-block h-4 w-4 transform rounded-full bg-zinc-950 transition ${
                        product.inStock
                          ? "translate-x-6 rtl:-translate-x-6"
                          : "translate-x-1 rtl:-translate-x-1"
                      }`}
                    />
                  </button>
                  <span
                    className={`text-xs font-semibold ${
                      product.inStock ? "text-emerald-400" : "text-red-400"
                    }`}
                  >
                    {product.inStock ? t("stock.inStock") : t("stock.soldOut")}
                  </span>
                </div>

                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => openEditModal(product)}
                    className="rounded-lg border border-zinc-800 bg-zinc-950 px-3 py-1.5 text-xs font-semibold text-zinc-200"
                  >
                    {t("common.edit")}
                  </button>
                  <button
                    type="button"
                    disabled={deletingId === product.id}
                    onClick={() => handleDelete(product)}
                    className="rounded-lg border border-zinc-800 bg-zinc-950 px-3 py-1.5 text-xs font-semibold text-red-400"
                  >
                    {t("common.delete")}
                  </button>
                </div>
              </div>
            </div>
          ))
        )}
      </div>

      {/* Add / Edit Product Modal */}
      {modalOpen && (
        <ProductFormModal
          key={editingProduct?.id ?? "new"}
          product={editingProduct}
          categories={categories}
          currencySymbol={currencySymbol}
          onClose={() => {
            setModalOpen(false);
            setEditingProduct(null);
          }}
          onSaved={handleSaved}
        />
      )}
    </div>
  );
}
