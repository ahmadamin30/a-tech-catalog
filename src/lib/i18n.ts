import ar from "@/locales/ar.json";
import en from "@/locales/en.json";
import tr from "@/locales/tr.json";

export const SUPPORTED_LOCALES = ["tr", "ar", "en"] as const;
export type Locale = (typeof SUPPORTED_LOCALES)[number];

export const DEFAULT_LOCALE: Locale = "tr";

export type Dictionary = typeof tr;

export const LOCALE_META: Record<
  Locale,
  { code: Locale; label: string; nativeLabel: string; dir: "ltr" | "rtl"; intlLocale: string }
> = {
  tr: {
    code: "tr",
    label: "Turkish",
    nativeLabel: "Türkçe",
    dir: "ltr",
    intlLocale: "tr-TR",
  },
  ar: {
    code: "ar",
    label: "Arabic",
    nativeLabel: "العربية",
    dir: "rtl",
    intlLocale: "ar-SA",
  },
  en: {
    code: "en",
    label: "English",
    nativeLabel: "English",
    dir: "ltr",
    intlLocale: "en-US",
  },
};

const DICTIONARIES: Record<Locale, Dictionary> = {
  tr,
  ar,
  en,
};

export function isValidLocale(value: string | null | undefined): value is Locale {
  return Boolean(value && SUPPORTED_LOCALES.includes(value as Locale));
}

export function normalizeLocale(value: string | null | undefined): Locale {
  return isValidLocale(value) ? value : DEFAULT_LOCALE;
}

export function getDirection(locale: Locale): "ltr" | "rtl" {
  return LOCALE_META[locale].dir;
}

export function getDictionary(locale: Locale): Dictionary {
  return DICTIONARIES[locale] ?? DICTIONARIES[DEFAULT_LOCALE];
}

/**
 * Interpolate `{placeholder}` tokens in a translation string.
 */
export function formatMessage(
  template: string,
  params: Record<string, string | number>
): string {
  return Object.entries(params).reduce(
    (result, [key, value]) => result.replaceAll(`{${key}}`, String(value)),
    template
  );
}

/**
 * Pick a localized field with automatic fallback to Turkish (`tr`),
 * which is the required primary language in the database.
 */
export function getLocalizedField(
  fields: { tr: string; ar?: string | null; en?: string | null },
  locale: Locale
): string {
  if (locale === "ar") {
    return fields.ar?.trim() || fields.tr;
  }
  if (locale === "en") {
    return fields.en?.trim() || fields.tr;
  }
  return fields.tr;
}

/**
 * Pick an optional localized field (such as product description)
 * with automatic fallback to Turkish.
 */
export function getLocalizedOptionalField(
  fields: { tr?: string | null; ar?: string | null; en?: string | null },
  locale: Locale
): string | null {
  if (locale === "ar") {
    return fields.ar?.trim() || fields.tr?.trim() || null;
  }
  if (locale === "en") {
    return fields.en?.trim() || fields.tr?.trim() || null;
  }
  return fields.tr?.trim() || null;
}

export function formatCurrency(
  amount: number,
  currencySymbol = "₺",
  locale: Locale = DEFAULT_LOCALE
): string {
  const formatted = new Intl.NumberFormat(LOCALE_META[locale].intlLocale, {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  }).format(amount);

  return locale === "ar" ? `${formatted} ${currencySymbol}` : `${currencySymbol}${formatted}`;
}

export interface WhatsAppOrderItem {
  name: string;
  sku?: string | null;
  quantity: number;
  unitPrice: number;
  tier: "retail" | "wholesale";
  subtotal: number;
}

export interface WhatsAppInvoiceInput {
  orderNumber: string;
  storeName: string;
  customerName: string;
  customerPhone: string;
  customerNote?: string | null;
  items: WhatsAppOrderItem[];
  totalAmount: number;
  totalSavings: number;
  currencySymbol?: string;
  locale?: Locale;
}

export function buildWhatsAppInvoiceMessage(input: WhatsAppInvoiceInput): string {
  const locale = input.locale ?? DEFAULT_LOCALE;
  const currency = input.currencySymbol ?? "₺";
  const t = getDictionary(locale).whatsapp;

  const lines: string[] = [
    `*${input.storeName} — ${t.header} (#${input.orderNumber})*`,
    `${t.orderNo}: *#${input.orderNumber}*`,
    `${t.customer}: ${input.customerName}`,
    `${t.phone}: ${input.customerPhone}`,
  ];

  if (input.customerNote?.trim()) {
    lines.push(`${t.note}: ${input.customerNote.trim()}`);
  }

  lines.push("", `*${t.itemsTitle}:*`);

  input.items.forEach((item, index) => {
    const tierLabel = item.tier === "wholesale" ? t.wholesaleTag : t.retailTag;
    const skuPart = item.sku ? ` (${item.sku})` : "";
    lines.push(
      `${index + 1}. ${item.name}${skuPart} — ${item.quantity} ${t.qtyShort} x ${formatCurrency(
        item.unitPrice,
        currency,
        locale
      )} [${tierLabel}] = *${formatCurrency(item.subtotal, currency, locale)}*`
    );
  });

  lines.push("");

  if (input.totalSavings > 0) {
    lines.push(
      `${t.savingsLine}: *${formatCurrency(input.totalSavings, currency, locale)}*`
    );
  }

  lines.push(
    `*${t.totalLine}: ${formatCurrency(input.totalAmount, currency, locale)}*`,
    "",
    `_${t.footer}_`
  );

  return lines.join("\n");
}
