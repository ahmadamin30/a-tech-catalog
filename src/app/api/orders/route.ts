import { Prisma } from "@prisma/client";
import { NextResponse } from "next/server";
import {
  handleApiError,
  isValidOrderStatus,
  parseJsonBody,
  parseNonNegativeNumber,
  trimToNonEmpty,
  trimToNull,
} from "@/lib/api-utils";
import { requireAdminAuth } from "@/lib/auth";
import { normalizeLocale } from "@/lib/i18n";
import { prisma } from "@/lib/prisma";

const ORDER_NUMBER_BASE = 1000;
const ORDER_NUMBER_PATTERN = /^ORD-(\d+)$/;

async function getNextOrderNumber(): Promise<string> {
  const existingOrders = await prisma.orderLog.findMany({
    select: { orderNumber: true },
  });

  let maxSequence = ORDER_NUMBER_BASE;
  for (const order of existingOrders) {
    const match = ORDER_NUMBER_PATTERN.exec(order.orderNumber);
    if (match) {
      const seq = Number.parseInt(match[1], 10);
      if (Number.isFinite(seq) && seq > maxSequence) {
        maxSequence = seq;
      }
    }
  }

  return `ORD-${maxSequence + 1}`;
}

function normalizeItemsJson(rawItemsJson: unknown, rawItems?: unknown): string | null {
  const source = rawItemsJson !== undefined ? rawItemsJson : rawItems;

  if (typeof source === "string") {
    const trimmed = source.trim();
    if (!trimmed) return null;
    try {
      const parsed: unknown = JSON.parse(trimmed);
      if (!Array.isArray(parsed) || parsed.length === 0) return null;
      return JSON.stringify(parsed);
    } catch {
      return null;
    }
  }

  if (Array.isArray(source) && source.length > 0) {
    return JSON.stringify(source);
  }

  return null;
}

export async function GET(request: Request) {
  const authError = await requireAdminAuth(request);
  if (authError) return authError;

  try {
    const { searchParams } = new URL(request.url);
    const statusParam = searchParams.get("status")?.trim();

    const where: Prisma.OrderLogWhereInput = {};
    if (statusParam) {
      if (!isValidOrderStatus(statusParam)) {
        return NextResponse.json(
          { error: "Invalid status filter." },
          { status: 400 }
        );
      }
      where.status = statusParam;
    }

    const orders = await prisma.orderLog.findMany({
      where,
      orderBy: { createdAt: "desc" },
    });

    return NextResponse.json(orders, { status: 200 });
  } catch (error) {
    return handleApiError(error, "Failed to fetch orders.");
  }
}

export async function POST(request: Request) {
  const parsed = await parseJsonBody(request);
  if (!parsed.ok) return parsed.response;

  const { data } = parsed;

  const customerName = trimToNonEmpty(data.customerName);
  const customerPhone = trimToNonEmpty(data.customerPhone);
  const customerNote = trimToNull(data.customerNote);
  const itemsJson = normalizeItemsJson(data.itemsJson, data.items);
  const totalAmount = parseNonNegativeNumber(data.totalAmount);
  const totalSavings =
    data.totalSavings === undefined
      ? 0
      : parseNonNegativeNumber(data.totalSavings);
  const language = normalizeLocale(
    typeof data.language === "string" ? data.language : undefined
  );

  const errors: string[] = [];
  if (!customerName) errors.push("customerName is required.");
  if (!customerPhone) errors.push("customerPhone is required.");
  if (!itemsJson) {
    errors.push("itemsJson must be a valid non-empty JSON array of order items.");
  }
  if (totalAmount === null) {
    errors.push("totalAmount is required and must be a non-negative number.");
  }
  if (totalSavings === null) {
    errors.push("totalSavings must be a non-negative number.");
  }

  if (errors.length > 0) {
    return NextResponse.json(
      { error: "Validation failed.", details: errors },
      { status: 400 }
    );
  }

  const maxAttempts = 3;
  for (let attempt = 1; attempt <= maxAttempts; attempt += 1) {
    try {
      const orderNumber = await getNextOrderNumber();

      const created = await prisma.orderLog.create({
        data: {
          orderNumber,
          customerName: customerName!,
          customerPhone: customerPhone!,
          customerNote,
          itemsJson: itemsJson!,
          totalAmount: totalAmount!,
          totalSavings: totalSavings!,
          language,
          status: "SENT_TO_WHATSAPP",
        },
      });

      return NextResponse.json(created, { status: 201 });
    } catch (error) {
      const isUniqueOrderNumberCollision =
        error instanceof Prisma.PrismaClientKnownRequestError &&
        error.code === "P2002" &&
        attempt < maxAttempts;

      if (isUniqueOrderNumberCollision) {
        continue;
      }

      return handleApiError(error, "Failed to create order log.");
    }
  }

  return NextResponse.json(
    { error: "Failed to generate a unique order number. Please retry." },
    { status: 500 }
  );
}
