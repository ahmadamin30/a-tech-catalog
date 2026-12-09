import { NextResponse } from "next/server";
import { isRequestAuthenticated } from "@/lib/auth";

export async function GET(request: Request) {
  const authenticated = await isRequestAuthenticated(request);

  if (!authenticated) {
    return NextResponse.json(
      { authenticated: false, error: "Unauthorized" },
      { status: 401 }
    );
  }

  return NextResponse.json({ authenticated: true }, { status: 200 });
}
