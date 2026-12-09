import { NextResponse } from "next/server";
import { buildClearedSessionCookieConfig } from "@/lib/auth";

export async function POST() {
  const response = NextResponse.json({ success: true }, { status: 200 });
  response.cookies.set(buildClearedSessionCookieConfig());
  return response;
}
