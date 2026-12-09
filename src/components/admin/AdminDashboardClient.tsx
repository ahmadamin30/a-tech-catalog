"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import {
  AlertTriangle,
  CheckCircle2,
  ClipboardList,
  Cpu,
  ExternalLink,
  FolderTree,
  LogOut,
  Package,
  Settings,
} from "lucide-react";
import { useLanguage } from "@/context/LanguageContext";
import { SUPPORTED_LOCALES, type Locale } from "@/lib/i18n";
import type { AdminOrderLog } from "@/types/admin";
import type {
  StorefrontCategory,
  StorefrontProduct,
  StorefrontSettings,
} from "@/types/catalog";
import { CategoriesManager } from "./CategoriesManager";
import { OrdersManager } from "./OrdersManager";
import { ProductsManager } from "./ProductsManager";
import { SettingsManager } from "./SettingsManager";

type AdminTab = "products" | "categories" | "orders" | "settings";

interface AdminDashboardClientProps {
  initialSettings: StorefrontSettings;
  initialCategories: StorefrontCategory[];
  initialProducts: StorefrontProduct[];
  initialOrders: AdminOrderLog[];
}

const LOCALE_SHORT_LABELS: Record<Locale, string> = {
  tr: "TR",
  ar: "AR",
  en: "EN",
};

export function AdminDashboardClient({
  initialSettings,
  initialCategories,
  initialProducts,
  initialOrders,
}: AdminDashboardClientProps) {
  const router = useRouter();
  const { language, setLanguage, t } = useLanguage();

  const [activeTab, setActiveTab] = useState<AdminTab>("products");
  const [settings, setSettings] = useState<StorefrontSettings>(initialSettings);
  const [categories, setCategories] =
    useState<StorefrontCategory[]>(initialCategories);
  const [products, setProducts] = useState<StorefrontProduct[]>(initialProducts);
  const [orders, setOrders] = useState<AdminOrderLog[]>(initialOrders);
  const [isLoggingOut, setIsLoggingOut] = useState(false);

  const [toast, setToast] = useState<{
    message: string;
    variant: "success" | "error";
  } | null>(null);
  const toastTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  const currencySymbol = settings.currencySymbol || "₺";
  const outOfStockCount = products.filter((p) => !p.inStock).length;

  useEffect(() => {
    return () => {
      if (toastTimerRef.current) clearTimeout(toastTimerRef.current);
    };
  }, []);

  const notify = useCallback(
    (message: string, variant: "success" | "error" = "success") => {
      setToast({ message, variant });
      if (toastTimerRef.current) clearTimeout(toastTimerRef.current);
      toastTimerRef.current = setTimeout(() => setToast(null), 3000);
    },
    []
  );

  const refreshCategories = useCallback(async () => {
    try {
      const res = await fetch("/api/categories");
      if (res.ok) {
        const data = (await res.json()) as StorefrontCategory[];
        setCategories(data);
      }
    } catch {
      // Non-fatal background refresh
    }
  }, []);

  const refreshProducts = useCallback(async () => {
    try {
      const res = await fetch("/api/products");
      if (res.ok) {
        const data = (await res.json()) as StorefrontProduct[];
        setProducts(data);
      }
    } catch {
      // Non-fatal background refresh
    }
  }, []);

  const refreshOrders = useCallback(async () => {
    try {
      const res = await fetch("/api/orders");
      if (res.status === 401) {
        router.replace("/admin/login");
        return;
      }
      if (res.ok) {
        const data = (await res.json()) as AdminOrderLog[];
        setOrders(data);
      }
    } catch {
      // Non-fatal background refresh
    }
  }, [router]);

  const handleLogout = async () => {
    setIsLoggingOut(true);
    try {
      await fetch("/api/auth/logout", { method: "POST" });
    } finally {
      router.replace("/admin/login");
      router.refresh();
    }
  };

  const tabs: {
    id: AdminTab;
    label: string;
    icon: React.ComponentType<{ className?: string }>;
    count?: number;
  }[] = [
    {
      id: "products",
      label: t("admin.products"),
      icon: Package,
      count: products.length,
    },
    {
      id: "categories",
      label: t("admin.categories"),
      icon: FolderTree,
      count: categories.length,
    },
    {
      id: "orders",
      label: t("admin.orders"),
      icon: ClipboardList,
      count: orders.length,
    },
    {
      id: "settings",
      label: t("admin.settings"),
      icon: Settings,
    },
  ];

  return (
    <div className="min-h-screen bg-zinc-950 text-zinc-50">
      {/* Top Admin Header */}
      <header className="sticky top-0 z-30 border-b border-zinc-800 bg-zinc-950/90 backdrop-blur-md">
        <div className="mx-auto flex max-w-7xl flex-wrap items-center justify-between gap-3 px-4 py-3.5 sm:px-6 lg:px-8">
          <div className="flex items-center gap-2.5">
            <div className="flex h-9 w-9 items-center justify-center rounded-xl border border-emerald-500/40 bg-emerald-500/15 text-emerald-400">
              <Cpu className="h-5 w-5" />
            </div>
            <div>
              <h1 className="text-base font-bold tracking-tight text-zinc-50">
                {settings.storeName || "A Tech"} Admin
              </h1>
              <p className="text-[11px] text-zinc-400">{t("admin.title")}</p>
            </div>
          </div>

          <div className="flex items-center gap-2">
            {/* Compact Language Switcher */}
            <div
              role="group"
              aria-label={t("nav.language")}
              className="hidden items-center rounded-xl border border-zinc-800 bg-zinc-900 p-1 sm:inline-flex"
            >
              {SUPPORTED_LOCALES.map((code) => {
                const active = language === code;
                return (
                  <button
                    key={code}
                    type="button"
                    onClick={() => setLanguage(code)}
                    className={`rounded-lg px-2 py-1 text-[11px] font-semibold transition ${
                      active
                        ? "bg-emerald-500 text-zinc-950"
                        : "text-zinc-400 hover:text-zinc-100"
                    }`}
                  >
                    {LOCALE_SHORT_LABELS[code]}
                  </button>
                );
              })}
            </div>

            <a
              href="/"
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex h-9 items-center gap-1.5 rounded-xl border border-zinc-800 bg-zinc-900 px-3 text-xs font-semibold text-zinc-200 transition hover:border-emerald-500/50 hover:text-emerald-300"
            >
              <span>View Store</span>
              <ExternalLink className="h-3.5 w-3.5" />
            </a>

            <button
              type="button"
              disabled={isLoggingOut}
              onClick={handleLogout}
              className="inline-flex h-9 items-center gap-1.5 rounded-xl border border-zinc-800 bg-zinc-900 px-3 text-xs font-semibold text-zinc-300 transition hover:border-red-500/40 hover:text-red-400 disabled:opacity-60"
            >
              <LogOut className="h-3.5 w-3.5" />
              <span>{t("admin.logout")}</span>
            </button>
          </div>
        </div>
      </header>

      <main className="mx-auto max-w-7xl space-y-6 px-4 py-6 sm:px-6 lg:px-8">
        {/* Summary KPI Strip */}
        <section className="grid grid-cols-2 gap-3 lg:grid-cols-4">
          <div className="rounded-2xl border border-zinc-800 bg-zinc-900 p-4">
            <div className="flex items-center justify-between text-xs text-zinc-400">
              <span>{t("admin.totalProducts")}</span>
              <Package className="h-4 w-4 text-emerald-400" />
            </div>
            <p className="mt-2 text-2xl font-extrabold tracking-tight text-zinc-50">
              {products.length}
            </p>
          </div>

          <div
            className={`rounded-2xl border p-4 ${
              outOfStockCount > 0
                ? "border-amber-500/35 bg-amber-500/10"
                : "border-zinc-800 bg-zinc-900"
            }`}
          >
            <div className="flex items-center justify-between text-xs text-zinc-400">
              <span className={outOfStockCount > 0 ? "text-amber-300" : ""}>
                {t("admin.outOfStockCount")}
              </span>
              <AlertTriangle
                className={`h-4 w-4 ${
                  outOfStockCount > 0 ? "text-amber-400" : "text-zinc-500"
                }`}
              />
            </div>
            <p
              className={`mt-2 text-2xl font-extrabold tracking-tight ${
                outOfStockCount > 0 ? "text-amber-400" : "text-zinc-50"
              }`}
            >
              {outOfStockCount}
            </p>
          </div>

          <div className="rounded-2xl border border-zinc-800 bg-zinc-900 p-4">
            <div className="flex items-center justify-between text-xs text-zinc-400">
              <span>{t("admin.activeCategories")}</span>
              <FolderTree className="h-4 w-4 text-emerald-400" />
            </div>
            <p className="mt-2 text-2xl font-extrabold tracking-tight text-zinc-50">
              {categories.length}
            </p>
          </div>

          <div className="rounded-2xl border border-zinc-800 bg-zinc-900 p-4">
            <div className="flex items-center justify-between text-xs text-zinc-400">
              <span>{t("admin.totalOrders")}</span>
              <ClipboardList className="h-4 w-4 text-amber-400" />
            </div>
            <p className="mt-2 text-2xl font-extrabold tracking-tight text-zinc-50">
              {orders.length}
            </p>
          </div>
        </section>

        {/* Tab Navigation */}
        <nav
          role="tablist"
          aria-label={t("admin.title")}
          className="no-scrollbar flex items-center gap-2 overflow-x-auto border-b border-zinc-800 pb-3"
        >
          {tabs.map((tab) => {
            const Icon = tab.icon;
            const active = activeTab === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                role="tab"
                aria-selected={active}
                onClick={() => setActiveTab(tab.id)}
                className={`inline-flex shrink-0 items-center gap-2 rounded-xl border px-4 py-2.5 text-xs font-semibold transition ${
                  active
                    ? "border-emerald-500 bg-emerald-500 text-zinc-950 shadow-sm shadow-emerald-500/25"
                    : "border-zinc-800 bg-zinc-900 text-zinc-300 hover:border-zinc-700 hover:text-zinc-50"
                }`}
              >
                <Icon className="h-4 w-4" />
                <span>{tab.label}</span>
                {tab.count !== undefined && (
                  <span
                    className={`rounded-full px-1.5 py-0.5 text-[10px] font-bold leading-none ${
                      active
                        ? "bg-zinc-950/20 text-zinc-950"
                        : "bg-zinc-800 text-zinc-400"
                    }`}
                  >
                    {tab.count}
                  </span>
                )}
              </button>
            );
          })}
        </nav>

        {/* Active Tab View */}
        <section>
          {activeTab === "products" && (
            <ProductsManager
              products={products}
              categories={categories}
              currencySymbol={currencySymbol}
              onProductsChange={setProducts}
              onRefreshCounts={refreshCategories}
              onNotify={notify}
            />
          )}

          {activeTab === "categories" && (
            <CategoriesManager
              categories={categories}
              onCategoriesChange={setCategories}
              onRefreshProducts={refreshProducts}
              onNotify={notify}
            />
          )}

          {activeTab === "orders" && (
            <OrdersManager
              orders={orders}
              currencySymbol={currencySymbol}
              onOrdersChange={setOrders}
              onRefreshOrders={refreshOrders}
              onNotify={notify}
            />
          )}

          {activeTab === "settings" && (
            <SettingsManager
              settings={settings}
              onSettingsUpdated={setSettings}
              onNotify={notify}
            />
          )}
        </section>
      </main>

      {/* Toast Notification */}
      {toast && (
        <div
          role="status"
          aria-live="polite"
          className={`fixed bottom-5 end-5 z-50 flex max-w-sm items-center gap-2.5 rounded-xl border px-4 py-3 text-xs font-semibold shadow-2xl shadow-black/60 backdrop-blur ${
            toast.variant === "error"
              ? "border-red-500/45 bg-zinc-900/95 text-red-300"
              : "border-emerald-500/45 bg-zinc-900/95 text-emerald-300"
          }`}
        >
          <CheckCircle2 className="h-4 w-4 shrink-0" />
          <span>{toast.message}</span>
        </div>
      )}
    </div>
  );
}
