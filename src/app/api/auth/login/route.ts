import bcrypt from "bcryptjs";
import { NextResponse } from "next/server";
import { handleApiError, parseJsonBody } from "@/lib/api-utils";
import {
  buildSessionCookieConfig,
  createSessionCookie,
} from "@/lib/auth";
import { prisma } from "@/lib/prisma";

export async function POST(request: Request) {
  const parsed = await parseJsonBody(request);
  if (!parsed.ok) return parsed.response;

  const password =
    typeof parsed.data.password === "string" ? parsed.data.password : "";

  if (!password) {
    return NextResponse.json(
      { error: "Invalid password" },
      { status: 401 }
    );
  }

  try {
    let settings = await prisma.storeSettings.findUnique({
      where: { id: "default" },
      select: { adminPasswordHash: true },
    });

    if (!settings) {
      const defaultHash = await bcrypt.hash("admin123", 10);
      settings = await prisma.storeSettings.create({
        data: {
          id: "default",
          storeName: "A Tech",
          whatsappNumber: "905320001453",
          currencySymbol: "₺",
          adminPasswordHash: defaultHash,
        },
        select: { adminPasswordHash: true },
      });
    }

    const isValid = await bcrypt.compare(password, settings.adminPasswordHash);
    if (!isValid) {
      return NextResponse.json(
        { error: "Invalid password" },
        { status: 401 }
      );
    }

    const token = await createSessionCookie();
    const response = NextResponse.json({ success: true }, { status: 200 });
    response.cookies.set(buildSessionCookieConfig(token));

    return response;
  } catch (error) {
    return handleApiError(error, "Failed to authenticate admin session.");
  }
}
