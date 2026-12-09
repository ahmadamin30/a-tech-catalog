import { Prisma } from "@prisma/client";
import bcrypt from "bcryptjs";
import { NextResponse } from "next/server";
import {
  handleApiError,
  parseJsonBody,
  trimToNonEmpty,
} from "@/lib/api-utils";
import { requireAdminAuth } from "@/lib/auth";
import { prisma } from "@/lib/prisma";

const DEFAULT_SETTINGS_ID = "default";

const SAFE_SETTINGS_SELECT = {
  id: true,
  storeName: true,
  whatsappNumber: true,
  currencySymbol: true,
  updatedAt: true,
} satisfies Prisma.StoreSettingsSelect;

async function ensureDefaultSettings() {
  const existing = await prisma.storeSettings.findUnique({
    where: { id: DEFAULT_SETTINGS_ID },
    select: SAFE_SETTINGS_SELECT,
  });

  if (existing) return existing;

  const adminPasswordHash = await bcrypt.hash("admin123", 10);
  return prisma.storeSettings.create({
    data: {
      id: DEFAULT_SETTINGS_ID,
      storeName: "A Tech",
      whatsappNumber: "905320001453",
      currencySymbol: "₺",
      adminPasswordHash,
    },
    select: SAFE_SETTINGS_SELECT,
  });
}

export async function GET() {
  try {
    const settings = await ensureDefaultSettings();
    return NextResponse.json(settings, { status: 200 });
  } catch (error) {
    return handleApiError(error, "Failed to fetch store settings.");
  }
}

export async function PATCH(request: Request) {
  const authError = await requireAdminAuth(request);
  if (authError) return authError;

  const parsed = await parseJsonBody(request);
  if (!parsed.ok) return parsed.response;

  const { data } = parsed;
  const updateData: Prisma.StoreSettingsUpdateInput = {};
  const errors: string[] = [];

  if ("storeName" in data) {
    const storeName = trimToNonEmpty(data.storeName);
    if (!storeName) {
      errors.push("storeName must be a non-empty string.");
    } else {
      updateData.storeName = storeName;
    }
  }

  if ("whatsappNumber" in data) {
    const rawNumber = trimToNonEmpty(data.whatsappNumber);
    if (!rawNumber) {
      errors.push("whatsappNumber must be a non-empty string.");
    } else {
      const normalizedNumber = rawNumber.replace(/[^\d]/g, "");
      if (normalizedNumber.length < 7) {
        errors.push("whatsappNumber must contain a valid phone number with country code.");
      } else {
        updateData.whatsappNumber = normalizedNumber;
      }
    }
  }

  if ("currencySymbol" in data) {
    const currencySymbol = trimToNonEmpty(data.currencySymbol);
    if (!currencySymbol) {
      errors.push("currencySymbol must be a non-empty string.");
    } else {
      updateData.currencySymbol = currencySymbol;
    }
  }

  if ("newPassword" in data && data.newPassword !== undefined && data.newPassword !== "") {
    if (typeof data.newPassword !== "string" || data.newPassword.trim().length < 4) {
      errors.push("newPassword must be a string with at least 4 characters.");
    } else {
      updateData.adminPasswordHash = await bcrypt.hash(data.newPassword.trim(), 10);
    }
  }

  if (errors.length > 0) {
    return NextResponse.json(
      { error: "Validation failed.", details: errors },
      { status: 400 }
    );
  }

  if (Object.keys(updateData).length === 0) {
    return NextResponse.json(
      { error: "No valid settings fields provided for update." },
      { status: 400 }
    );
  }

  try {
    await ensureDefaultSettings();

    const updated = await prisma.storeSettings.update({
      where: { id: DEFAULT_SETTINGS_ID },
      data: updateData,
      select: SAFE_SETTINGS_SELECT,
    });

    return NextResponse.json(updated, { status: 200 });
  } catch (error) {
    return handleApiError(error, "Failed to update store settings.");
  }
}
