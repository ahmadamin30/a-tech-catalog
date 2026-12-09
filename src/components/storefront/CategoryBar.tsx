"use client";

import { useEffect, useState } from "react";
import { Check, LayoutGrid, Sparkles, X } from "lucide-react";
import { useLanguage } from "@/context/LanguageContext";
import type { StorefrontCategory } from "@/types/catalog";
import { CategoryIcon } from "./CategoryIcon";

interface CategoryBarProps {
  categories: StorefrontCategory[];
  selectedCategory: string;
  onSelectCategory: (slug: string) => void;
  inStockOnly: boolean;
  onToggleInStockOnly: () => void;
  featuredOnly: boolean;
  onToggleFeaturedOnly: () => void;
  totalProductsCount: number;
}

export function CategoryBar({
  categories,
  selectedCategory,
  onSelectCategory,
  inStockOnly,
  onToggleInStockOnly,
  featuredOnly,
  onToggleFeaturedOnly,
  totalProductsCount,
}: CategoryBarProps) {
  const { t, getLocalizedField } = useLanguage();
  const [modalOpen, setModalOpen] = useState(false);

  useEffect(() => {
    if (!modalOpen) return;
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        setModalOpen(false);
      }
    };
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [modalOpen]);

  const handleModalSelect = (slug: string) => {
    onSelectCategory(slug);
    setModalOpen(false);
  };

  return (
    <>
      <div className="space-y-3">
        {/* Top Row: All Categories Modal Button + Quick Toggles */}
        <div className="flex flex-wrap items-center justify-between gap-2.5">
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => setModalOpen(true)}
              className="inline-flex items-center gap-2 rounded-xl border border-zinc-800 bg-zinc-900 px-3.5 py-2 text-xs font-semibold text-zinc-100 transition hover:border-emerald-500/50 hover:bg-zinc-800/80"
            >
              <LayoutGrid className="h-4 w-4 text-emerald-400" />
              <span>{t("common.allCategories")}</span>
              <span className="rounded-md bg-zinc-800 px-1.5 py-0.5 text-[11px] text-zinc-300">
                {categories.length}
              </span>
            </button>
          </div>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={onToggleFeaturedOnly}
              aria-pressed={featuredOnly}
              className={`inline-flex items-center gap-1.5 rounded-xl border px-3 py-1.5 text-xs font-medium transition ${
                featuredOnly
                  ? "border-amber-500/50 bg-amber-500/15 text-amber-300"
                  : "border-zinc-800 bg-zinc-900 text-zinc-400 hover:border-zinc-700 hover:text-zinc-200"
              }`}
            >
              <Sparkles className="h-3.5 w-3.5" />
              <span>{t("search.featuredOnly")}</span>
            </button>

            <button
              type="button"
              onClick={onToggleInStockOnly}
              aria-pressed={inStockOnly}
              className={`inline-flex items-center gap-1.5 rounded-xl border px-3 py-1.5 text-xs font-medium transition ${
                inStockOnly
                  ? "border-emerald-500/50 bg-emerald-500/15 text-emerald-300"
                  : "border-zinc-800 bg-zinc-900 text-zinc-400 hover:border-zinc-700 hover:text-zinc-200"
              }`}
            >
              <Check className="h-3.5 w-3.5" />
              <span>{t("search.inStockOnly")}</span>
            </button>
          </div>
        </div>

        {/* Horizontal Scrollable Category Pills (scales cleanly to 30+ categories) */}
        <div
          role="tablist"
          aria-label={t("nav.categories")}
          className="no-scrollbar flex items-center gap-2 overflow-x-auto pb-1"
        >
          <button
            type="button"
            role="tab"
            aria-selected={selectedCategory === ""}
            onClick={() => onSelectCategory("")}
            className={`inline-flex shrink-0 items-center gap-2 rounded-full border px-4 py-2 text-xs font-semibold transition ${
              selectedCategory === ""
                ? "border-emerald-500 bg-emerald-500 text-zinc-950 shadow-sm shadow-emerald-500/25"
                : "border-zinc-800 bg-zinc-900 text-zinc-300 hover:border-zinc-700 hover:text-zinc-50"
            }`}
          >
            <span>{t("search.filterAll")}</span>
            <span
              className={`rounded-full px-1.5 py-0.5 text-[11px] leading-none ${
                selectedCategory === ""
                  ? "bg-zinc-950/20 text-zinc-950"
                  : "bg-zinc-800 text-zinc-400"
              }`}
            >
              {totalProductsCount}
            </span>
          </button>

          {categories.map((category) => {
            const isSelected = selectedCategory === category.slug;
            const name = getLocalizedField(category, "name");
            return (
              <button
                key={category.id}
                type="button"
                role="tab"
                aria-selected={isSelected}
                onClick={() => onSelectCategory(category.slug)}
                className={`inline-flex shrink-0 items-center gap-2 rounded-full border px-4 py-2 text-xs font-semibold transition ${
                  isSelected
                    ? "border-emerald-500 bg-emerald-500 text-zinc-950 shadow-sm shadow-emerald-500/25"
                    : "border-zinc-800 bg-zinc-900 text-zinc-300 hover:border-emerald-500/40 hover:text-zinc-50"
                }`}
              >
                <CategoryIcon
                  name={category.icon}
                  className={`h-3.5 w-3.5 ${
                    isSelected ? "text-zinc-950" : "text-emerald-400"
                  }`}
                />
                <span>{name}</span>
                <span
                  className={`rounded-full px-1.5 py-0.5 text-[11px] leading-none ${
                    isSelected
                      ? "bg-zinc-950/20 text-zinc-950"
                      : "bg-zinc-800 text-zinc-400"
                  }`}
                >
                  {category._count.products}
                </span>
              </button>
            );
          })}
        </div>
      </div>

      {/* Expandable All Categories Grid Modal */}
      {modalOpen && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 p-4 backdrop-blur-sm"
          role="dialog"
          aria-modal="true"
          aria-label={t("common.allCategories")}
          onClick={() => setModalOpen(false)}
        >
          <div
            className="flex max-h-[85vh] w-full max-w-3xl flex-col overflow-hidden rounded-2xl border border-zinc-800 bg-zinc-950 shadow-2xl"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between border-b border-zinc-800 px-5 py-4">
              <div className="flex items-center gap-2.5">
                <LayoutGrid className="h-5 w-5 text-emerald-400" />
                <h2 className="text-base font-semibold text-zinc-50">
                  {t("common.allCategories")}
                </h2>
                <span className="rounded-md bg-zinc-900 px-2 py-0.5 text-xs text-zinc-400 ring-1 ring-zinc-800">
                  {categories.length}
                </span>
              </div>
              <button
                type="button"
                onClick={() => setModalOpen(false)}
                aria-label={t("nav.close")}
                className="rounded-lg p-1.5 text-zinc-400 transition hover:bg-zinc-900 hover:text-zinc-100"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            <div className="grid grid-cols-1 gap-3 overflow-y-auto p-5 sm:grid-cols-2 md:grid-cols-3">
              <button
                type="button"
                onClick={() => handleModalSelect("")}
                className={`flex items-center justify-between gap-3 rounded-xl border p-3.5 text-start transition ${
                  selectedCategory === ""
                    ? "border-emerald-500/60 bg-emerald-500/15 text-emerald-300"
                    : "border-zinc-800 bg-zinc-900 text-zinc-200 hover:border-zinc-700"
                }`}
              >
                <div className="flex items-center gap-3 min-w-0">
                  <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-zinc-950 text-emerald-400 ring-1 ring-zinc-800">
                    <LayoutGrid className="h-4 w-4" />
                  </div>
                  <span className="truncate text-sm font-semibold">
                    {t("search.filterAll")}
                  </span>
                </div>
                <span className="shrink-0 rounded-md bg-zinc-950 px-2 py-0.5 text-xs font-medium text-zinc-400 ring-1 ring-zinc-800">
                  {totalProductsCount}
                </span>
              </button>

              {categories.map((category) => {
                const isSelected = selectedCategory === category.slug;
                const name = getLocalizedField(category, "name");
                return (
                  <button
                    key={category.id}
                    type="button"
                    onClick={() => handleModalSelect(category.slug)}
                    className={`flex items-center justify-between gap-3 rounded-xl border p-3.5 text-start transition ${
                      isSelected
                        ? "border-emerald-500/60 bg-emerald-500/15 text-emerald-300"
                        : "border-zinc-800 bg-zinc-900 text-zinc-200 hover:border-emerald-500/40"
                    }`}
                  >
                    <div className="flex items-center gap-3 min-w-0">
                      <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-zinc-950 text-emerald-400 ring-1 ring-zinc-800">
                        <CategoryIcon name={category.icon} className="h-4 w-4" />
                      </div>
                      <span className="truncate text-sm font-semibold">
                        {name}
                      </span>
                    </div>
                    <span className="shrink-0 rounded-md bg-zinc-950 px-2 py-0.5 text-xs font-medium text-zinc-400 ring-1 ring-zinc-800">
                      {category._count.products}
                    </span>
                  </button>
                );
              })}
            </div>
          </div>
        </div>
      )}
    </>
  );
}
