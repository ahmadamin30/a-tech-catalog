import { Prisma } from "@prisma/client";
import { NextResponse } from "next/server";

export const ALLOWED_ORDER_STATUSES = [
  "SENT_TO_WHATSAPP",
  "CONFIRMED",
  "COMPLETED",
  "CANCELLED",
] as const;

export type OrderStatus = (typeof ALLOWED_ORDER_STATUSES)[number];

export function isValidOrderStatus(value: unknown): value is OrderStatus {
  return (
    typeof value === "string" &&
    ALLOWED_ORDER_STATUSES.includes(value as OrderStatus)
  );
}

const TURKISH_CHAR_MAP: Record<string, string> = {
  ç: "c",
  Ç: "c",
  ğ: "g",
  Ğ: "g",
  ı: "i",
  I: "i",
  İ: "i",
  ö: "o",
  Ö: "o",
  ş: "s",
  Ş: "s",
  ü: "u",
  Ü: "u",
};

/**
 * Generate a clean, URL-safe slug with proper Turkish transliteration.
 */
export function slugify(input: string): string {
  const transliterated = input.replace(
    /[çÇğĞıIİöÖşŞüÜ]/g,
    (char) => TURKISH_CHAR_MAP[char] ?? char
  );

  return transliterated
    .normalize("NFKD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .replace(/-{2,}/g, "-");
}

/**
 * Normalize text for Turkish/Arabic/English case-insensitive search.
 */
export function normalizeSearchText(input: string): string {
  return input
    .toLocaleLowerCase("tr-TR")
    .normalize("NFKD")
    .replace(/[\u0300-\u036f]/g, "")
    .trim();
}

export function trimToNonEmpty(value: unknown): string | null {
  if (typeof value !== "string") return null;
  const trimmed = value.trim();
  return trimmed.length > 0 ? trimmed : null;
}

export function trimToNull(value: unknown): string | null {
  if (value === null || value === undefined) return null;
  if (typeof value !== "string") return null;
  const trimmed = value.trim();
  return trimmed.length > 0 ? trimmed : null;
}

export function parseNonNegativeNumber(value: unknown): number | null {
  if (typeof value === "number") {
    return Number.isFinite(value) && value >= 0 ? value : null;
  }
  if (typeof value === "string" && value.trim() !== "") {
    const parsed = Number(value);
    return Number.isFinite(parsed) && parsed >= 0 ? parsed : null;
  }
  return null;
}

export function parsePositiveInt(value: unknown): number | null {
  const num = parseNonNegativeNumber(value);
  if (num === null || !Number.isInteger(num) || num < 1) return null;
  return num;
}

export function parseIntValue(value: unknown): number | null {
  if (typeof value === "number") {
    return Number.isInteger(value) ? value : null;
  }
  if (typeof value === "string" && value.trim() !== "") {
    const parsed = Number(value);
    return Number.isInteger(parsed) ? parsed : null;
  }
  return null;
}

export type ParsedJsonBody =
  | { ok: true; data: Record<string, unknown> }
  | { ok: false; response: NextResponse };

export async function parseJsonBody(request: Request): Promise<ParsedJsonBody> {
  try {
    const parsed: unknown = await request.json();
    if (!parsed || typeof parsed !== "object" || Array.isArray(parsed)) {
      return {
        ok: false,
        response: NextResponse.json(
          { error: "Request body must be a valid JSON object." },
          { status: 400 }
        ),
      };
    }
    return { ok: true, data: parsed as Record<string, unknown> };
  } catch {
    return {
      ok: false,
      response: NextResponse.json(
        { error: "Invalid JSON payload." },
        { status: 400 }
      ),
    };
  }
}

export function handleApiError(
  error: unknown,
  fallbackMessage = "Internal server error."
): NextResponse {
  if (error instanceof Prisma.PrismaClientKnownRequestError) {
    if (error.code === "P2002") {
      const target = Array.isArray(error.meta?.target)
        ? error.meta.target.join(", ")
        : typeof error.meta?.target === "string"
          ? error.meta.target
          : "unique field";
      return NextResponse.json(
        { error: `A record with this ${target} already exists.` },
        { status: 409 }
      );
    }

    if (error.code === "P2025") {
      return NextResponse.json(
        { error: "Requested record was not found." },
        { status: 404 }
      );
    }

    if (error.code === "P2003") {
      return NextResponse.json(
        { error: "Referenced related record does not exist." },
        { status: 400 }
      );
    }
  }

  if (error instanceof Prisma.PrismaClientValidationError) {
    return NextResponse.json(
      { error: "Invalid data provided for database operation." },
      { status: 400 }
    );
  }

  console.error(`[API Error] ${fallbackMessage}:`, error);
  return NextResponse.json({ error: fallbackMessage }, { status: 500 });
}
