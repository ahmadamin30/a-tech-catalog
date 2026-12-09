"use client";

import { useState } from "react";
import { Loader2, Pencil, Plus, Trash2, X } from "lucide-react";
import { CategoryIcon } from "@/components/storefront/CategoryIcon";
import { useLanguage } from "@/context/LanguageContext";
import type { StorefrontCategory } from "@/types/catalog";

interface CategoriesManagerProps {
  categories: StorefrontCategory[];
  onCategoriesChange: React.Dispatch<React.SetStateAction<StorefrontCategory[]>>;
  onRefreshProducts: () => void;
  onNotify: (message: string, variant?: "success" | "error") => void;
}

const ICON_PRESETS = [
  "Shield",
  "Smartphone",
  "Zap",
  "Cable",
  "Headphones",
  "MonitorSmartphone",
  "Layers",
  "BatteryCharging",
  "Package",
  "Cpu",
  "Watch",
  "Tablet",
  "Wrench",
  "Tag",
];

export function CategoriesManager({
  categories,
  onCategoriesChange,
  onRefreshProducts,
  onNotify,
}: CategoriesManagerProps) {
  const { t } = useLanguage();

  const [editingId, setEditingId] = useState<string | null>(null);
  const [nameTr, setNameTr] = useState("");
  const [nameAr, setNameAr] = useState("");
  const [nameEn, setNameEn] = useState("");
  const [slug, setSlug] = useState("");
  const [icon, setIcon] = useState("Package");
  const [sortOrder, setSortOrder] = useState("0");
  const [isSaving, setIsSaving] = useState(false);
  const [deletingId, setDeletingId] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  const resetForm = () => {
    setEditingId(null);
    setNameTr("");
    setNameAr("");
    setNameEn("");
    setSlug("");
    setIcon("Package");
    setSortOrder(String(categories.length + 1));
    setError(null);
  };

  const startEdit = (cat: StorefrontCategory) => {
    setEditingId(cat.id);
    setNameTr(cat.nameTr);
    setNameAr(cat.nameAr ?? "");
    setNameEn(cat.nameEn ?? "");
    setSlug(cat.slug);
    setIcon(cat.icon || "Package");
    setSortOrder(String(cat.sortOrder));
    setError(null);
  };

  const handleSubmit = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setError(null);

    if (!nameTr.trim()) {
      setError("Turkish category name (nameTr) is required.");
      return;
    }

    const parsedSort = Number.parseInt(sortOrder, 10);
    if (!Number.isInteger(parsedSort)) {
      setError("Sort order must be an integer.");
      return;
    }

    setIsSaving(true);
    try {
      const payload: Record<string, unknown> = {
        nameTr: nameTr.trim(),
        nameAr: nameAr.trim() || null,
        nameEn: nameEn.trim() || null,
        icon: icon.trim() || "Package",
        sortOrder: parsedSort,
      };
      if (slug.trim()) {
        payload.slug = slug.trim();
      }

      const isEdit = Boolean(editingId);
      const url = isEdit ? `/api/categories/${editingId}` : "/api/categories";
      const method = isEdit ? "PATCH" : "POST";

      const response = await fetch(url, {
        method,
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });

      const body = (await response.json().catch(() => null)) as
        | (StorefrontCategory & { error?: string })
        | null;

      if (!response.ok || !body?.id) {
        throw new Error(body?.error || "Failed to save category.");
      }

      onCategoriesChange((prev) => {
        const next = isEdit
          ? prev.map((item) => (item.id === body.id ? body : item))
          : [...prev, body];
        return [...next].sort((a, b) => a.sortOrder - b.sortOrder);
      });

      onNotify(
        isEdit
          ? `Updated category "${body.nameTr}".`
          : `Created category "${body.nameTr}".`,
        "success"
      );
      resetForm();
      if (isEdit) {
        onRefreshProducts();
      }
    } catch (saveErr) {
      setError(
        saveErr instanceof Error ? saveErr.message : "Failed to save category."
      );
    } finally {
      setIsSaving(false);
    }
  };

  const handleDelete = async (cat: StorefrontCategory) => {
    const productCount = cat._count.products;
    const warning =
      productCount > 0
        ? `Delete "${cat.nameTr}"? WARNING: This will also delete ${productCount} linked product(s)!`
        : `Delete category "${cat.nameTr}"?`;

    if (!window.confirm(warning)) return;

    setDeletingId(cat.id);
    try {
      const response = await fetch(`/api/categories/${cat.id}`, {
        method: "DELETE",
      });
      if (!response.ok) {
        throw new Error("Failed to delete category.");
      }

      onCategoriesChange((prev) => prev.filter((item) => item.id !== cat.id));
      if (editingId === cat.id) resetForm();
      if (productCount > 0) onRefreshProducts();
      onNotify(`Deleted category "${cat.nameTr}".`, "success");
    } catch {
      onNotify("Failed to delete category.", "error");
    } finally {
      setDeletingId(null);
    }
  };

  return (
    <div className="grid grid-cols-1 gap-5 lg:grid-cols-12">
      {/* Left: Create / Edit Category Form */}
      <form
        onSubmit={handleSubmit}
        className="space-y-4 rounded-2xl border border-zinc-800 bg-zinc-900 p-5 lg:col-span-4 lg:self-start"
      >
        <div className="flex items-center justify-between">
          <h2 className="text-sm font-bold text-zinc-50">
            {editingId ? t("admin.editCategory") : t("admin.addCategory")}
          </h2>
          {editingId && (
            <button
              type="button"
              onClick={resetForm}
              className="inline-flex items-center gap-1 rounded-lg px-2 py-1 text-[11px] font-medium text-zinc-400 hover:bg-zinc-800 hover:text-zinc-100"
            >
              <X className="h-3.5 w-3.5" />
              <span>{t("admin.cancel")}</span>
            </button>
          )}
        </div>

        <div className="space-y-3">
          <div>
            <label className="mb-1 block text-xs font-medium text-zinc-300">
              {t("admin.turkishPrimary")} *
            </label>
            <input
              type="text"
              required
              value={nameTr}
              onChange={(e) => setNameTr(e.target.value)}
              placeholder="Powerbankler"
              className="w-full rounded-xl border border-zinc-800 bg-zinc-950 px-3 py-2.5 text-xs text-zinc-100 placeholder:text-zinc-500 focus:border-emerald-500/60 focus:outline-none"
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
              placeholder="باور بانك"
              className="w-full rounded-xl border border-zinc-800 bg-zinc-950 px-3 py-2.5 text-xs text-zinc-100 placeholder:text-zinc-500 focus:border-emerald-500/60 focus:outline-none"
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
              placeholder="Power Banks"
              className="w-full rounded-xl border border-zinc-800 bg-zinc-950 px-3 py-2.5 text-xs text-zinc-100 placeholder:text-zinc-500 focus:border-emerald-500/60 focus:outline-none"
            />
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="mb-1 block text-xs font-medium text-zinc-300">
                Sort Order
              </label>
              <input
                type="number"
                value={sortOrder}
                onChange={(e) => setSortOrder(e.target.value)}
                className="w-full rounded-xl border border-zinc-800 bg-zinc-950 px-3 py-2.5 text-xs text-zinc-100 focus:border-emerald-500/60 focus:outline-none"
              />
            </div>

            <div>
              <label className="mb-1 block text-xs font-medium text-zinc-300">
                Slug (Optional)
              </label>
              <input
                type="text"
                value={slug}
                onChange={(e) => setSlug(e.target.value)}
                placeholder="auto-generated"
                className="w-full rounded-xl border border-zinc-800 bg-zinc-950 px-3 py-2.5 font-mono text-xs text-zinc-100 placeholder:text-zinc-500 focus:border-emerald-500/60 focus:outline-none"
              />
            </div>
          </div>

          {/* Icon Selector */}
          <div>
            <label className="mb-1.5 block text-xs font-medium text-zinc-300">
              Icon ({icon})
            </label>
            <div className="flex flex-wrap gap-1.5">
              {ICON_PRESETS.map((preset) => {
                const active = icon === preset;
                return (
                  <button
                    key={preset}
                    type="button"
                    title={preset}
                    onClick={() => setIcon(preset)}
                    className={`flex h-9 w-9 items-center justify-center rounded-xl border transition ${
                      active
                        ? "border-emerald-500 bg-emerald-500/20 text-emerald-300"
                        : "border-zinc-800 bg-zinc-950 text-zinc-400 hover:border-zinc-700 hover:text-zinc-100"
                    }`}
                  >
                    <CategoryIcon name={preset} className="h-4 w-4" />
                  </button>
                );
              })}
            </div>
          </div>
        </div>

        {error && (
          <p className="rounded-xl border border-red-500/35 bg-red-500/10 px-3 py-2 text-xs text-red-300">
            {error}
          </p>
        )}

        <button
          type="submit"
          disabled={isSaving}
          className="flex h-10 w-full items-center justify-center gap-2 rounded-xl bg-emerald-500 px-4 text-xs font-bold text-zinc-950 shadow-sm shadow-emerald-500/20 transition hover:bg-emerald-400 disabled:opacity-60"
        >
          {isSaving ? (
            <Loader2 className="h-4 w-4 animate-spin" />
          ) : (
            <Plus className="h-4 w-4" />
          )}
          <span>
            {editingId ? t("admin.saveChanges") : t("admin.addCategory")}
          </span>
        </button>
      </form>

      {/* Right: Categories Table */}
      <div className="overflow-hidden rounded-2xl border border-zinc-800 bg-zinc-900 lg:col-span-8">
        <div className="overflow-x-auto">
          <table className="w-full text-start text-xs">
            <thead className="border-b border-zinc-800 bg-zinc-950/70 text-[11px] font-semibold uppercase tracking-wide text-zinc-400">
              <tr>
                <th className="px-4 py-3 text-start">#</th>
                <th className="px-4 py-3 text-start">TR</th>
                <th className="px-4 py-3 text-start">AR</th>
                <th className="px-4 py-3 text-start">EN</th>
                <th className="px-4 py-3 text-center">{t("admin.products")}</th>
                <th className="px-4 py-3 text-end">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-zinc-800/80">
              {categories.map((cat) => (
                <tr
                  key={cat.id}
                  className={`transition hover:bg-zinc-800/35 ${
                    editingId === cat.id ? "bg-emerald-500/5" : ""
                  }`}
                >
                  <td className="px-4 py-3 font-mono text-zinc-400">
                    {cat.sortOrder}
                  </td>
                  <td className="px-4 py-3">
                    <div className="flex items-center gap-2.5">
                      <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-zinc-950 text-emerald-400 ring-1 ring-zinc-800">
                        <CategoryIcon name={cat.icon} className="h-4 w-4" />
                      </div>
                      <div>
                        <p className="font-semibold text-zinc-100">
                          {cat.nameTr}
                        </p>
                        <p className="font-mono text-[10px] text-zinc-500">
                          /{cat.slug}
                        </p>
                      </div>
                    </div>
                  </td>
                  <td dir="rtl" className="px-4 py-3 text-zinc-300">
                    {cat.nameAr || <span className="text-zinc-600">—</span>}
                  </td>
                  <td className="px-4 py-3 text-zinc-300">
                    {cat.nameEn || <span className="text-zinc-600">—</span>}
                  </td>
                  <td className="px-4 py-3 text-center">
                    <span className="inline-flex rounded-full border border-zinc-800 bg-zinc-950 px-2.5 py-0.5 font-semibold text-zinc-200">
                      {cat._count.products}
                    </span>
                  </td>
                  <td className="px-4 py-3 text-end">
                    <div className="inline-flex items-center gap-1.5">
                      <button
                        type="button"
                        onClick={() => startEdit(cat)}
                        className="rounded-lg border border-zinc-800 bg-zinc-950 p-1.5 text-zinc-300 transition hover:border-emerald-500/50 hover:text-emerald-300"
                        title={t("common.edit")}
                      >
                        <Pencil className="h-3.5 w-3.5" />
                      </button>
                      <button
                        type="button"
                        disabled={deletingId === cat.id}
                        onClick={() => handleDelete(cat)}
                        className="rounded-lg border border-zinc-800 bg-zinc-950 p-1.5 text-zinc-400 transition hover:border-red-500/40 hover:text-red-400 disabled:opacity-50"
                        title={t("common.delete")}
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
