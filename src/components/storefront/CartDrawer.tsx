"use client";

import { useEffect, useState } from "react";
import {
  BadgePercent,
  CheckCircle2,
  ExternalLink,
  Loader2,
  MessageCircle,
  Minus,
  Plus,
  ShoppingBag,
  Sparkles,
  Trash2,
  X,
} from "lucide-react";
import { useCart } from "@/context/CartContext";
import { useLanguage } from "@/context/LanguageContext";
import { buildWhatsAppInvoiceMessage } from "@/lib/i18n";
import type { StorefrontSettings } from "@/types/catalog";

interface CartDrawerProps {
  initialSettings: StorefrontSettings;
}

interface OrderConfirmationState {
  orderNumber: string;
  totalAmount: number;
  totalSavings: number;
  currencySymbol: string;
  whatsappUrl: string;
}

export function CartDrawer({ initialSettings }: CartDrawerProps) {
  const {
    items,
    totalItems,
    totalAmount,
    totalSavings,
    isOpen,
    closeCart,
    updateQty,
    removeItem,
    clearCart,
  } = useCart();
  const { language, t, getLocalizedField, formatPrice } = useLanguage();

  const [settings, setSettings] = useState<StorefrontSettings>(initialSettings);
  const [customerName, setCustomerName] = useState("");
  const [customerPhone, setCustomerPhone] = useState("");
  const [customerNote, setCustomerNote] = useState("");
  const [formError, setFormError] = useState<string | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [confirmation, setConfirmation] =
    useState<OrderConfirmationState | null>(null);

  const currencySymbol = settings.currencySymbol || "₺";

  // Refresh live settings whenever drawer opens
  useEffect(() => {
    if (!isOpen) return;

    let active = true;
    fetch("/api/settings")
      .then((res) => (res.ok ? res.json() : null))
      .then((data: StorefrontSettings | null) => {
        if (active && data?.storeName) {
          setSettings(data);
        }
      })
      .catch(() => {
        // Keep initialSettings fallback
      });

    return () => {
      active = false;
    };
  }, [isOpen]);

  // Escape key & scroll lock while drawer is open
  useEffect(() => {
    if (!isOpen) return;

    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";

    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        closeCart();
      }
    };

    window.addEventListener("keydown", handleKeyDown);
    return () => {
      document.body.style.overflow = prevOverflow;
      window.removeEventListener("keydown", handleKeyDown);
    };
  }, [isOpen, closeCart]);

  if (!isOpen) return null;

  const handleClose = () => {
    if (confirmation) {
      setConfirmation(null);
    }
    setFormError(null);
    closeCart();
  };

  const handleCheckoutSubmit = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setFormError(null);

    const trimmedName = customerName.trim();
    const trimmedPhone = customerPhone.trim();
    const trimmedNote = customerNote.trim();

    if (!trimmedName || !trimmedPhone) {
      setFormError(t("cart.requiredField"));
      return;
    }

    if (items.length === 0) return;

    setIsSubmitting(true);

    try {
      // 1. Fetch fresh store settings (whatsappNumber, storeName, currencySymbol)
      let liveSettings = settings;
      try {
        const settingsRes = await fetch("/api/settings");
        if (settingsRes.ok) {
          const parsedSettings = (await settingsRes.json()) as StorefrontSettings;
          if (parsedSettings?.whatsappNumber) {
            liveSettings = parsedSettings;
            setSettings(parsedSettings);
          }
        }
      } catch {
        // Use cached settings if settings fetch fails
      }

      const activeCurrency = liveSettings.currencySymbol || "₺";
      const activeStoreName = liveSettings.storeName || "A Tech";
      const sanitizedPhone = (liveSettings.whatsappNumber || "905320001453").replace(
        /[^\d]/g,
        ""
      );

      // 2. Log order via POST /api/orders
      const orderItemsPayload = items.map((item) => ({
        productId: item.product.id,
        sku: item.product.sku,
        name: getLocalizedField(item.product, "name"),
        nameTr: item.product.nameTr,
        quantity: item.quantity,
        tier: item.isWholesaleApplied ? ("wholesale" as const) : ("retail" as const),
        unitPrice: item.appliedUnitPrice,
        retailPrice: item.product.retailPrice,
        wholesalePrice: item.product.wholesalePrice,
        subtotal: item.lineSubtotal,
        savings: item.itemSavings,
      }));

      const orderRes = await fetch("/api/orders", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          customerName: trimmedName,
          customerPhone: trimmedPhone,
          customerNote: trimmedNote || null,
          itemsJson: JSON.stringify(orderItemsPayload),
          totalAmount,
          totalSavings,
          language,
        }),
      });

      if (!orderRes.ok) {
        const errBody = (await orderRes.json().catch(() => null)) as {
          error?: string;
        } | null;
        throw new Error(errBody?.error || t("cart.orderSubmitError"));
      }

      const createdOrder = (await orderRes.json()) as { orderNumber: string };

      // 3. Build structured multi-language WhatsApp invoice message
      const invoiceMessage = buildWhatsAppInvoiceMessage({
        orderNumber: createdOrder.orderNumber,
        storeName: activeStoreName,
        customerName: trimmedName,
        customerPhone: trimmedPhone,
        customerNote: trimmedNote || null,
        items: orderItemsPayload.map((entry) => ({
          name: entry.name,
          sku: entry.sku,
          quantity: entry.quantity,
          unitPrice: entry.unitPrice,
          tier: entry.tier,
          subtotal: entry.subtotal,
        })),
        totalAmount,
        totalSavings,
        currencySymbol: activeCurrency,
        locale: language,
      });

      const whatsappUrl = `https://wa.me/${sanitizedPhone}?text=${encodeURIComponent(
        invoiceMessage
      )}`;

      // 4. Open WhatsApp in new tab, clear cart, show order confirmation state
      window.open(whatsappUrl, "_blank", "noopener,noreferrer");

      setConfirmation({
        orderNumber: createdOrder.orderNumber,
        totalAmount,
        totalSavings,
        currencySymbol: activeCurrency,
        whatsappUrl,
      });
      clearCart();
      setCustomerNote("");
    } catch (error) {
      setFormError(
        error instanceof Error ? error.message : t("cart.orderSubmitError")
      );
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex justify-end bg-black/75 backdrop-blur-sm"
      role="dialog"
      aria-modal="true"
      aria-label={t("cart.title")}
      onClick={handleClose}
    >
      {/* Slide-over panel anchored to logical end (right in LTR, left in RTL) */}
      <aside
        className="flex h-full w-full max-w-md flex-col border-s border-zinc-800 bg-zinc-950 shadow-2xl"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Drawer Header */}
        <div className="flex items-center justify-between border-b border-zinc-800 px-5 py-4">
          <div className="flex items-center gap-2.5">
            <div className="flex h-9 w-9 items-center justify-center rounded-xl border border-emerald-500/40 bg-emerald-500/15 text-emerald-400">
              <ShoppingBag className="h-4 w-4" />
            </div>
            <div>
              <h2 className="text-base font-bold text-zinc-50">
                {t("cart.title")}
              </h2>
              {!confirmation && (
                <p className="text-xs text-zinc-400">
                  {t("cart.itemCount", { count: totalItems })}
                </p>
              )}
            </div>
          </div>

          <div className="flex items-center gap-2">
            {!confirmation && items.length > 0 && (
              <button
                type="button"
                onClick={clearCart}
                className="rounded-lg px-2.5 py-1.5 text-xs font-medium text-zinc-400 transition hover:bg-zinc-900 hover:text-red-400"
              >
                {t("cart.clearCart")}
              </button>
            )}
            <button
              type="button"
              onClick={handleClose}
              aria-label={t("nav.close")}
              className="flex h-9 w-9 items-center justify-center rounded-xl border border-zinc-800 bg-zinc-900 text-zinc-400 transition hover:border-zinc-700 hover:text-zinc-50"
            >
              <X className="h-4 w-4" />
            </button>
          </div>
        </div>

        {/* Drawer Content */}
        {confirmation ? (
          <div className="flex flex-1 flex-col items-center justify-center p-6 text-center">
            <div className="flex h-16 w-16 items-center justify-center rounded-2xl border border-emerald-500/40 bg-emerald-500/15 text-emerald-400 shadow-lg shadow-emerald-500/10">
              <CheckCircle2 className="h-8 w-8" />
            </div>

            <h3 className="mt-5 text-xl font-bold text-zinc-50">
              {t("cart.orderConfirmedTitle")}
            </h3>
            <p className="mt-1.5 max-w-xs text-xs leading-relaxed text-zinc-400">
              {t("cart.orderConfirmedSubtitle")}
            </p>

            <div className="mt-5 w-full rounded-2xl border border-zinc-800 bg-zinc-900 p-4 text-start">
              <div className="flex items-center justify-between text-xs text-zinc-400">
                <span>{t("cart.orderNumber")}</span>
                <span className="rounded-md border border-emerald-500/35 bg-emerald-500/10 px-2.5 py-0.5 font-mono text-sm font-bold text-emerald-400">
                  #{confirmation.orderNumber}
                </span>
              </div>

              {confirmation.totalSavings > 0 && (
                <div className="mt-3 flex items-center justify-between text-xs text-emerald-400">
                  <span>{t("cart.totalSavings")}</span>
                  <span className="font-bold">
                    -{formatPrice(confirmation.totalSavings, confirmation.currencySymbol)}
                  </span>
                </div>
              )}

              <div className="mt-3 flex items-center justify-between border-t border-zinc-800 pt-3 text-sm font-bold text-zinc-50">
                <span>{t("cart.grandTotal")}</span>
                <span>
                  {formatPrice(confirmation.totalAmount, confirmation.currencySymbol)}
                </span>
              </div>
            </div>

            <div className="mt-6 flex w-full flex-col gap-2.5">
              <a
                href={confirmation.whatsappUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="flex h-11 w-full items-center justify-center gap-2 rounded-xl bg-emerald-500 px-4 text-sm font-bold text-zinc-950 shadow-sm shadow-emerald-500/20 transition hover:bg-emerald-400"
              >
                <MessageCircle className="h-4 w-4" />
                <span>{t("cart.openWhatsappAgain")}</span>
                <ExternalLink className="h-3.5 w-3.5" />
              </a>

              <button
                type="button"
                onClick={handleClose}
                className="flex h-11 w-full items-center justify-center rounded-xl border border-zinc-800 bg-zinc-900 px-4 text-sm font-semibold text-zinc-200 transition hover:border-zinc-700 hover:text-zinc-50"
              >
                {t("cart.continueShopping")}
              </button>
            </div>
          </div>
        ) : items.length === 0 ? (
          <div className="flex flex-1 flex-col items-center justify-center p-6 text-center">
            <div className="flex h-16 w-16 items-center justify-center rounded-2xl border border-zinc-800 bg-zinc-900 text-zinc-500">
              <ShoppingBag className="h-8 w-8" />
            </div>
            <h3 className="mt-4 text-base font-semibold text-zinc-100">
              {t("cart.emptyTitle")}
            </h3>
            <p className="mt-1.5 max-w-xs text-xs leading-relaxed text-zinc-400">
              {t("cart.emptySubtitle")}
            </p>
            <button
              type="button"
              onClick={handleClose}
              className="mt-6 rounded-xl bg-emerald-500 px-5 py-2.5 text-xs font-bold text-zinc-950 transition hover:bg-emerald-400"
            >
              {t("cart.browseProducts")}
            </button>
          </div>
        ) : (
          <div className="flex flex-1 flex-col overflow-y-auto">
            {/* Cart Items List */}
            <div className="space-y-3 p-4">
              {items.map((item) => {
                const name = getLocalizedField(item.product, "name");
                const hasDiscount =
                  item.product.wholesalePrice < item.product.retailPrice;

                return (
                  <div
                    key={item.product.id}
                    className="rounded-2xl border border-zinc-800 bg-zinc-900/90 p-3.5"
                  >
                    <div className="flex gap-3">
                      {/* Thumbnail */}
                      <div className="h-16 w-16 shrink-0 overflow-hidden rounded-xl border border-zinc-800 bg-zinc-950">
                        {/* eslint-disable-next-line @next/next/no-img-element */}
                        <img
                          src={
                            item.product.imageUrl ||
                            "/images/products/placeholder.svg"
                          }
                          alt={name}
                          className="h-full w-full object-cover"
                        />
                      </div>

                      {/* Info & Controls */}
                      <div className="min-w-0 flex-1">
                        <div className="flex items-start justify-between gap-2">
                          <h3 className="line-clamp-2 text-xs font-semibold leading-snug text-zinc-50">
                            {name}
                          </h3>
                          <button
                            type="button"
                            onClick={() => removeItem(item.product.id)}
                            aria-label={t("cart.remove")}
                            className="shrink-0 rounded-lg p-1 text-zinc-500 transition hover:bg-zinc-800 hover:text-red-400"
                          >
                            <Trash2 className="h-3.5 w-3.5" />
                          </button>
                        </div>

                        <div className="mt-1 flex items-center gap-2 text-[11px] text-zinc-400">
                          <span>
                            {formatPrice(item.appliedUnitPrice, currencySymbol)}{" "}
                            {t("pricing.perUnit")}
                          </span>
                          <span
                            className={`rounded px-1.5 py-0.5 text-[10px] font-semibold ${
                              item.isWholesaleApplied
                                ? "bg-emerald-500/15 text-emerald-300"
                                : "bg-zinc-800 text-zinc-300"
                            }`}
                          >
                            {item.isWholesaleApplied
                              ? t("pricing.wholesaleLabel")
                              : t("pricing.retailLabel")}
                          </span>
                        </div>

                        {/* Stepper + Line Subtotal */}
                        <div className="mt-2.5 flex items-center justify-between gap-2">
                          <div className="flex h-8 items-center rounded-lg border border-zinc-800 bg-zinc-950">
                            <button
                              type="button"
                              onClick={() =>
                                updateQty(item.product.id, item.quantity - 1)
                              }
                              aria-label="-"
                              className="flex h-full w-7 items-center justify-center text-zinc-400 transition hover:text-zinc-100"
                            >
                              <Minus className="h-3 w-3" />
                            </button>
                            <input
                              type="number"
                              min={1}
                              max={999}
                              value={item.quantity}
                              aria-label={t("cart.quantity")}
                              onChange={(e) => {
                                const parsed = Number.parseInt(e.target.value, 10);
                                if (Number.isFinite(parsed) && parsed >= 1) {
                                  updateQty(item.product.id, parsed);
                                }
                              }}
                              className="w-9 bg-transparent text-center text-xs font-bold text-zinc-100 focus:outline-none [appearance:textfield] [&::-webkit-inner-spin-button]:appearance-none [&::-webkit-outer-spin-button]:appearance-none"
                            />
                            <button
                              type="button"
                              onClick={() =>
                                updateQty(item.product.id, item.quantity + 1)
                              }
                              aria-label="+"
                              className="flex h-full w-7 items-center justify-center text-zinc-400 transition hover:text-zinc-100"
                            >
                              <Plus className="h-3 w-3" />
                            </button>
                          </div>

                          <div className="text-end">
                            {item.isWholesaleApplied && item.itemSavings > 0 && (
                              <p className="text-[10px] text-zinc-500 line-through">
                                {formatPrice(item.lineRetailTotal, currencySymbol)}
                              </p>
                            )}
                            <p className="text-sm font-bold text-zinc-50">
                              {formatPrice(item.lineSubtotal, currencySymbol)}
                            </p>
                          </div>
                        </div>
                      </div>
                    </div>

                    {/* Dynamic Wholesale Tier Status or Smart Amber Upsell Nudge */}
                    {item.isWholesaleApplied ? (
                      <div className="mt-3 flex items-center justify-between gap-2 rounded-xl border border-emerald-500/35 bg-gradient-to-r from-emerald-500/15 to-amber-500/10 px-3 py-2 text-[11px]">
                        <span className="flex items-center gap-1.5 font-semibold text-emerald-300">
                          <Sparkles className="h-3.5 w-3.5 shrink-0 text-amber-400" />
                          {t("pricing.unlockedWholesale")}
                        </span>
                        {item.itemSavings > 0 && (
                          <span className="shrink-0 font-bold text-emerald-400">
                            {t("pricing.youSave", {
                              amount: formatPrice(item.itemSavings, currencySymbol),
                            })}
                          </span>
                        )}
                      </div>
                    ) : (
                      hasDiscount &&
                      item.unitsNeededForWholesale > 0 && (
                        <div className="mt-3 flex items-center justify-between gap-2.5 rounded-xl border border-amber-500/35 bg-amber-500/10 px-3 py-2">
                          <div className="flex min-w-0 items-start gap-1.5 text-[11px] leading-snug text-amber-200">
                            <BadgePercent className="mt-0.5 h-3.5 w-3.5 shrink-0 text-amber-400" />
                            <span>
                              {t("cart.upsellNudge", {
                                remaining: item.unitsNeededForWholesale,
                                price: formatPrice(
                                  item.product.wholesalePrice,
                                  currencySymbol
                                ),
                                savings: formatPrice(
                                  item.potentialExtraSavings,
                                  currencySymbol
                                ),
                              })}
                            </span>
                          </div>
                          <button
                            type="button"
                            onClick={() =>
                              updateQty(
                                item.product.id,
                                item.product.minWholesaleQty
                              )
                            }
                            className="shrink-0 rounded-lg bg-amber-500 px-2.5 py-1.5 text-[11px] font-extrabold text-zinc-950 shadow-sm shadow-amber-500/20 transition hover:bg-amber-400"
                          >
                            {t("cart.quickUpgrade", {
                              remaining: item.unitsNeededForWholesale,
                            })}
                          </button>
                        </div>
                      )
                    )}
                  </div>
                );
              })}
            </div>

            {/* Summary & WhatsApp Checkout Form */}
            <form
              onSubmit={handleCheckoutSubmit}
              className="mt-auto space-y-4 border-t border-zinc-800 bg-zinc-900/70 p-5"
            >
              {/* Total Wholesale Savings Banner */}
              {totalSavings > 0 && (
                <div className="flex items-center justify-between gap-2 rounded-xl border border-emerald-500/40 bg-emerald-500/15 px-3.5 py-2.5 text-xs">
                  <span className="flex items-center gap-1.5 font-semibold text-emerald-300">
                    <Sparkles className="h-4 w-4 text-emerald-400" />
                    {t("cart.totalSavings")}
                  </span>
                  <span className="text-sm font-extrabold text-emerald-400">
                    -{formatPrice(totalSavings, currencySymbol)}
                  </span>
                </div>
              )}

              {/* Grand Total */}
              <div className="flex items-baseline justify-between">
                <span className="text-sm font-medium text-zinc-400">
                  {t("cart.grandTotal")}
                </span>
                <span className="text-2xl font-extrabold tracking-tight text-zinc-50">
                  {formatPrice(totalAmount, currencySymbol)}
                </span>
              </div>

              {/* Minimal Customer Checkout Fields */}
              <div className="space-y-2.5 border-t border-zinc-800 pt-3.5">
                <p className="text-xs font-semibold uppercase tracking-wide text-zinc-400">
                  {t("cart.customerDetails")}
                </p>

                <div>
                  <label
                    htmlFor="checkout-name"
                    className="mb-1 block text-xs font-medium text-zinc-300"
                  >
                    {t("cart.customerName")} *
                  </label>
                  <input
                    id="checkout-name"
                    type="text"
                    required
                    value={customerName}
                    onChange={(e) => setCustomerName(e.target.value)}
                    placeholder={t("cart.customerNamePlaceholder")}
                    className="w-full rounded-xl border border-zinc-800 bg-zinc-950 px-3 py-2.5 text-xs text-zinc-100 placeholder:text-zinc-500 transition focus:border-emerald-500/60 focus:outline-none focus:ring-2 focus:ring-emerald-500/20"
                  />
                </div>

                <div>
                  <label
                    htmlFor="checkout-phone"
                    className="mb-1 block text-xs font-medium text-zinc-300"
                  >
                    {t("cart.customerPhone")} *
                  </label>
                  <input
                    id="checkout-phone"
                    type="tel"
                    required
                    value={customerPhone}
                    onChange={(e) => setCustomerPhone(e.target.value)}
                    placeholder={t("cart.customerPhonePlaceholder")}
                    className="w-full rounded-xl border border-zinc-800 bg-zinc-950 px-3 py-2.5 text-xs text-zinc-100 placeholder:text-zinc-500 transition focus:border-emerald-500/60 focus:outline-none focus:ring-2 focus:ring-emerald-500/20"
                  />
                </div>

                <div>
                  <label
                    htmlFor="checkout-note"
                    className="mb-1 block text-xs font-medium text-zinc-300"
                  >
                    {t("cart.customerNote")}
                  </label>
                  <textarea
                    id="checkout-note"
                    rows={2}
                    value={customerNote}
                    onChange={(e) => setCustomerNote(e.target.value)}
                    placeholder={t("cart.customerNotePlaceholder")}
                    className="w-full resize-none rounded-xl border border-zinc-800 bg-zinc-950 px-3 py-2 text-xs text-zinc-100 placeholder:text-zinc-500 transition focus:border-emerald-500/60 focus:outline-none focus:ring-2 focus:ring-emerald-500/20"
                  />
                </div>
              </div>

              {formError && (
                <p
                  role="alert"
                  className="rounded-xl border border-red-500/35 bg-red-500/10 px-3 py-2 text-xs font-medium text-red-300"
                >
                  {formError}
                </p>
              )}

              <button
                type="submit"
                disabled={isSubmitting}
                className="flex h-12 w-full items-center justify-center gap-2 rounded-xl bg-emerald-500 px-4 text-sm font-extrabold text-zinc-950 shadow-lg shadow-emerald-500/20 transition hover:bg-emerald-400 disabled:cursor-not-allowed disabled:opacity-60"
              >
                {isSubmitting ? (
                  <>
                    <Loader2 className="h-4 w-4 animate-spin" />
                    <span>{t("cart.submittingOrder")}</span>
                  </>
                ) : (
                  <>
                    <MessageCircle className="h-4 w-4" />
                    <span>{t("cart.sendWhatsappOrder")}</span>
                  </>
                )}
              </button>
            </form>
          </div>
        )}
      </aside>
    </div>
  );
}
