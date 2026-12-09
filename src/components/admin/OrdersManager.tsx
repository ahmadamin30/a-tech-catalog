"use client";

import { useState } from "react";
import {
  ChevronDown,
  ChevronUp,
  MessageCircle,
  Phone,
  RefreshCw,
  ShoppingBag,
  Sparkles,
  StickyNote,
} from "lucide-react";
import { useLanguage } from "@/context/LanguageContext";
import { ALLOWED_ORDER_STATUSES, type OrderStatus } from "@/lib/api-utils";
import type { AdminOrderLog, ParsedOrderItem } from "@/types/admin";

interface OrdersManagerProps {
  orders: AdminOrderLog[];
  currencySymbol: string;
  onOrdersChange: React.Dispatch<React.SetStateAction<AdminOrderLog[]>>;
  onRefreshOrders: () => Promise<void>;
  onNotify: (message: string, variant?: "success" | "error") => void;
}

const STATUS_BADGE_STYLES: Record<string, string> = {
  SENT_TO_WHATSAPP:
    "border-amber-500/35 bg-amber-500/15 text-amber-300",
  CONFIRMED:
    "border-sky-500/35 bg-sky-500/15 text-sky-300",
  COMPLETED:
    "border-emerald-500/40 bg-emerald-500/15 text-emerald-300",
  CANCELLED:
    "border-red-500/35 bg-red-500/15 text-red-300",
};

function parseOrderItems(itemsJson: string): ParsedOrderItem[] {
  try {
    const parsed: unknown = JSON.parse(itemsJson);
    return Array.isArray(parsed) ? (parsed as ParsedOrderItem[]) : [];
  } catch {
    return [];
  }
}

function cleanPhoneForWhatsApp(phone: string): string {
  const digits = phone.replace(/[^\d]/g, "");
  if (digits.startsWith("0") && digits.length === 11) {
    return `90${digits.slice(1)}`;
  }
  return digits;
}

export function OrdersManager({
  orders,
  currencySymbol,
  onOrdersChange,
  onRefreshOrders,
  onNotify,
}: OrdersManagerProps) {
  const { t, formatPrice, language } = useLanguage();
  const [expandedId, setExpandedId] = useState<string | null>(null);
  const [statusFilter, setStatusFilter] = useState<string>("ALL");
  const [updatingId, setUpdatingId] = useState<string | null>(null);
  const [isRefreshing, setIsRefreshing] = useState(false);

  const getStatusLabel = (status: string) => {
    switch (status) {
      case "SENT_TO_WHATSAPP":
        return t("admin.statusSent");
      case "CONFIRMED":
        return t("admin.statusConfirmed");
      case "COMPLETED":
        return t("admin.statusCompleted");
      case "CANCELLED":
        return t("admin.statusCancelled");
      default:
        return status;
    }
  };

  const filteredOrders =
    statusFilter === "ALL"
      ? orders
      : orders.filter((order) => order.status === statusFilter);

  const handleStatusChange = async (order: AdminOrderLog, nextStatus: OrderStatus) => {
    setUpdatingId(order.id);
    const previousStatus = order.status;

    onOrdersChange((prev) =>
      prev.map((item) =>
        item.id === order.id ? { ...item, status: nextStatus } : item
      )
    );

    try {
      const response = await fetch(`/api/orders/${order.id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ status: nextStatus }),
      });

      if (!response.ok) {
        throw new Error("Failed to update order status.");
      }

      onNotify(
        `Order #${order.orderNumber} → ${getStatusLabel(nextStatus)}`,
        "success"
      );
    } catch {
      onOrdersChange((prev) =>
        prev.map((item) =>
          item.id === order.id ? { ...item, status: previousStatus } : item
        )
      );
      onNotify("Could not update order status.", "error");
    } finally {
      setUpdatingId(null);
    }
  };

  const handleRefresh = async () => {
    setIsRefreshing(true);
    try {
      await onRefreshOrders();
    } finally {
      setIsRefreshing(false);
    }
  };

  const formatDate = (iso: string) => {
    try {
      const intlLocale =
        language === "ar" ? "ar-SA" : language === "en" ? "en-US" : "tr-TR";
      return new Intl.DateTimeFormat(intlLocale, {
        dateStyle: "medium",
        timeStyle: "short",
      }).format(new Date(iso));
    } catch {
      return iso;
    }
  };

  return (
    <div className="space-y-4">
      {/* Toolbar */}
      <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-zinc-800 bg-zinc-900/70 p-4">
        <div className="flex flex-wrap items-center gap-1.5">
          <button
            type="button"
            onClick={() => setStatusFilter("ALL")}
            className={`rounded-xl border px-3 py-1.5 text-xs font-semibold transition ${
              statusFilter === "ALL"
                ? "border-emerald-500/50 bg-emerald-500/15 text-emerald-300"
                : "border-zinc-800 bg-zinc-950 text-zinc-400 hover:text-zinc-200"
            }`}
          >
            {t("search.filterAll")} ({orders.length})
          </button>
          {ALLOWED_ORDER_STATUSES.map((status) => (
            <button
              key={status}
              type="button"
              onClick={() => setStatusFilter(status)}
              className={`rounded-xl border px-3 py-1.5 text-xs font-semibold transition ${
                statusFilter === status
                  ? STATUS_BADGE_STYLES[status]
                  : "border-zinc-800 bg-zinc-950 text-zinc-400 hover:text-zinc-200"
              }`}
            >
              {getStatusLabel(status)}
            </button>
          ))}
        </div>

        <button
          type="button"
          onClick={handleRefresh}
          disabled={isRefreshing}
          className="inline-flex items-center gap-1.5 rounded-xl border border-zinc-800 bg-zinc-950 px-3 py-2 text-xs font-semibold text-zinc-300 transition hover:border-emerald-500/50 hover:text-emerald-300 disabled:opacity-60"
        >
          <RefreshCw
            className={`h-3.5 w-3.5 ${isRefreshing ? "animate-spin" : ""}`}
          />
          <span>Refresh</span>
        </button>
      </div>

      {/* Orders List */}
      {filteredOrders.length === 0 ? (
        <div className="flex flex-col items-center justify-center rounded-2xl border border-zinc-800 bg-zinc-900 px-6 py-16 text-center">
          <div className="flex h-12 w-12 items-center justify-center rounded-2xl border border-zinc-800 bg-zinc-950 text-zinc-500">
            <ShoppingBag className="h-6 w-6" />
          </div>
          <p className="mt-3 text-sm font-semibold text-zinc-200">
            {t("admin.orderLogs")}
          </p>
          <p className="mt-1 text-xs text-zinc-500">
            No logged orders match this filter yet.
          </p>
        </div>
      ) : (
        <div className="space-y-3">
          {filteredOrders.map((order) => {
            const isExpanded = expandedId === order.id;
            const parsedItems = parseOrderItems(order.itemsJson);
            const waPhone = cleanPhoneForWhatsApp(order.customerPhone);
            const badgeStyle =
              STATUS_BADGE_STYLES[order.status] ??
              "border-zinc-700 bg-zinc-800 text-zinc-300";

            return (
              <div
                key={order.id}
                className="overflow-hidden rounded-2xl border border-zinc-800 bg-zinc-900"
              >
                {/* Order Summary Row */}
                <div className="flex flex-col gap-3 p-4 lg:flex-row lg:items-center lg:justify-between">
                  <div className="flex flex-wrap items-center gap-3">
                    <button
                      type="button"
                      onClick={() =>
                        setExpandedId(isExpanded ? null : order.id)
                      }
                      aria-expanded={isExpanded}
                      className="inline-flex items-center gap-1.5 rounded-xl border border-emerald-500/35 bg-emerald-500/10 px-3 py-1.5 font-mono text-xs font-bold text-emerald-400 transition hover:bg-emerald-500/20"
                    >
                      <span>#{order.orderNumber}</span>
                      {isExpanded ? (
                        <ChevronUp className="h-3.5 w-3.5" />
                      ) : (
                        <ChevronDown className="h-3.5 w-3.5" />
                      )}
                    </button>

                    <div>
                      <p className="text-sm font-semibold text-zinc-100">
                        {order.customerName}
                      </p>
                      <p className="text-[11px] text-zinc-500">
                        {formatDate(order.createdAt)} •{" "}
                        <span className="uppercase">{order.language}</span> •{" "}
                        {parsedItems.length} item(s)
                      </p>
                    </div>

                    <div className="flex items-center gap-1.5">
                      <a
                        href={`tel:${order.customerPhone}`}
                        className="inline-flex items-center gap-1 rounded-lg border border-zinc-800 bg-zinc-950 px-2.5 py-1 text-xs font-medium text-zinc-300 transition hover:border-zinc-700 hover:text-zinc-50"
                      >
                        <Phone className="h-3 w-3 text-emerald-400" />
                        <span>{order.customerPhone}</span>
                      </a>
                      {waPhone && (
                        <a
                          href={`https://wa.me/${waPhone}`}
                          target="_blank"
                          rel="noopener noreferrer"
                          title="WhatsApp"
                          className="inline-flex h-7 w-7 items-center justify-center rounded-lg border border-emerald-500/35 bg-emerald-500/10 text-emerald-400 transition hover:bg-emerald-500/20"
                        >
                          <MessageCircle className="h-3.5 w-3.5" />
                        </a>
                      )}
                    </div>
                  </div>

                  {/* Right Side: Totals + Status Selector */}
                  <div className="flex flex-wrap items-center justify-between gap-3 border-t border-zinc-800 pt-3 lg:justify-end lg:border-t-0 lg:pt-0">
                    <div className="text-start lg:text-end">
                      <p className="text-base font-extrabold text-zinc-50">
                        {formatPrice(order.totalAmount, currencySymbol)}
                      </p>
                      {order.totalSavings > 0 && (
                        <p className="inline-flex items-center gap-1 text-[11px] font-semibold text-emerald-400">
                          <Sparkles className="h-3 w-3" />
                          <span>
                            -{formatPrice(order.totalSavings, currencySymbol)}
                          </span>
                        </p>
                      )}
                    </div>

                    <div className="flex items-center gap-2">
                      <span
                        className={`hidden rounded-full border px-2.5 py-1 text-[11px] font-semibold sm:inline-flex ${badgeStyle}`}
                      >
                        {getStatusLabel(order.status)}
                      </span>

                      <select
                        value={order.status}
                        disabled={updatingId === order.id}
                        aria-label={t("admin.orderStatus")}
                        onChange={(e) =>
                          handleStatusChange(order, e.target.value as OrderStatus)
                        }
                        className="rounded-xl border border-zinc-700 bg-zinc-950 px-3 py-1.5 text-xs font-semibold text-zinc-100 focus:border-emerald-500/60 focus:outline-none disabled:opacity-60"
                      >
                        {ALLOWED_ORDER_STATUSES.map((status) => (
                          <option key={status} value={status}>
                            {getStatusLabel(status)}
                          </option>
                        ))}
                      </select>
                    </div>
                  </div>
                </div>

                {/* Expandable Itemized Details */}
                {isExpanded && (
                  <div className="border-t border-zinc-800 bg-zinc-950/70 p-4 space-y-3">
                    {order.customerNote && (
                      <div className="flex items-start gap-2 rounded-xl border border-amber-500/25 bg-amber-500/5 px-3.5 py-2.5 text-xs text-amber-200">
                        <StickyNote className="mt-0.5 h-4 w-4 shrink-0 text-amber-400" />
                        <div>
                          <span className="font-semibold text-amber-300">
                            {t("whatsapp.note")}:{" "}
                          </span>
                          <span>{order.customerNote}</span>
                        </div>
                      </div>
                    )}

                    <div className="overflow-x-auto rounded-xl border border-zinc-800">
                      <table className="w-full text-start text-xs">
                        <thead className="border-b border-zinc-800 bg-zinc-900 text-[11px] text-zinc-400">
                          <tr>
                            <th className="px-3 py-2 text-start">Item</th>
                            <th className="px-3 py-2 text-center">
                              {t("pricing.tierApplied")}
                            </th>
                            <th className="px-3 py-2 text-end">
                              {t("cart.quantity")}
                            </th>
                            <th className="px-3 py-2 text-end">Unit</th>
                            <th className="px-3 py-2 text-end">
                              {t("cart.subtotal")}
                            </th>
                          </tr>
                        </thead>
                        <tbody className="divide-y divide-zinc-800/70">
                          {parsedItems.map((item, index) => {
                            const qty = item.quantity ?? item.qty ?? 1;
                            const isWholesale = item.tier === "wholesale";
                            const unitPrice = item.unitPrice ?? 0;
                            const subtotal = item.subtotal ?? unitPrice * qty;

                            return (
                              <tr key={`${order.id}-${index}`}>
                                <td className="px-3 py-2.5">
                                  <p className="font-medium text-zinc-100">
                                    {item.name || item.nameTr || "Product"}
                                  </p>
                                  {item.sku && (
                                    <p className="font-mono text-[10px] text-zinc-500">
                                      {item.sku}
                                    </p>
                                  )}
                                </td>
                                <td className="px-3 py-2.5 text-center">
                                  <span
                                    className={`inline-flex rounded-full px-2 py-0.5 text-[10px] font-bold ${
                                      isWholesale
                                        ? "border border-amber-500/40 bg-amber-500/15 text-amber-300"
                                        : "border border-zinc-700 bg-zinc-800 text-zinc-300"
                                    }`}
                                  >
                                    {isWholesale
                                      ? t("pricing.wholesaleLabel")
                                      : t("pricing.retailLabel")}
                                  </span>
                                </td>
                                <td className="px-3 py-2.5 text-end font-semibold text-zinc-200">
                                  {qty}
                                </td>
                                <td className="px-3 py-2.5 text-end text-zinc-300">
                                  {formatPrice(unitPrice, currencySymbol)}
                                </td>
                                <td className="px-3 py-2.5 text-end font-bold text-zinc-50">
                                  {formatPrice(subtotal, currencySymbol)}
                                </td>
                              </tr>
                            );
                          })}
                        </tbody>
                      </table>
                    </div>
                  </div>
                )}
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
