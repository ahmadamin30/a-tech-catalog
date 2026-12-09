import { NextResponse } from "next/server";

export const ADMIN_SESSION_COOKIE_NAME = "atech_admin_session";
export const SESSION_MAX_AGE_SECONDS = 60 * 60 * 24 * 7; // 7 days

const DEFAULT_AUTH_SECRET = "a-tech-default-secret-key";

interface SessionPayload {
  role: "admin";
  iat: number;
  exp: number;
}

function getAuthSecret(): string {
  return process.env.AUTH_SECRET || DEFAULT_AUTH_SECRET;
}

function bytesToBase64Url(bytes: Uint8Array): string {
  let binary = "";
  for (let i = 0; i < bytes.length; i += 1) {
    binary += String.fromCharCode(bytes[i]);
  }
  return btoa(binary).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/g, "");
}

function base64UrlToBytes(base64Url: string): Uint8Array | null {
  try {
    const padded = base64Url
      .replace(/-/g, "+")
      .replace(/_/g, "/")
      .padEnd(Math.ceil(base64Url.length / 4) * 4, "=");
    const binary = atob(padded);
    const bytes = new Uint8Array(binary.length);
    for (let i = 0; i < binary.length; i += 1) {
      bytes[i] = binary.charCodeAt(i);
    }
    return bytes;
  } catch {
    return null;
  }
}

async function importHmacKey(): Promise<CryptoKey> {
  const encoder = new TextEncoder();
  return crypto.subtle.importKey(
    "raw",
    encoder.encode(getAuthSecret()),
    { name: "HMAC", hash: "SHA-256" },
    false,
    ["sign", "verify"]
  );
}

/**
 * Create a signed HMAC-SHA256 session token valid for 7 days.
 * Uses the standard Web Crypto API so it works identically in both Edge Middleware and Node.js.
 */
export async function createSessionCookie(): Promise<string> {
  const nowSeconds = Math.floor(Date.now() / 1000);
  const payload: SessionPayload = {
    role: "admin",
    iat: nowSeconds,
    exp: nowSeconds + SESSION_MAX_AGE_SECONDS,
  };

  const encoder = new TextEncoder();
  const payloadEncoded = bytesToBase64Url(encoder.encode(JSON.stringify(payload)));
  const key = await importHmacKey();
  const signatureBuffer = await crypto.subtle.sign(
    "HMAC",
    key,
    encoder.encode(payloadEncoded)
  );
  const signatureEncoded = bytesToBase64Url(new Uint8Array(signatureBuffer));

  return `${payloadEncoded}.${signatureEncoded}`;
}

/**
 * Verify a signed session cookie token's HMAC-SHA256 signature and expiration.
 */
export async function verifySessionCookie(
  cookieValue: string | null | undefined
): Promise<boolean> {
  if (!cookieValue || typeof cookieValue !== "string") {
    return false;
  }

  const parts = cookieValue.split(".");
  if (parts.length !== 2) {
    return false;
  }

  const [payloadEncoded, signatureEncoded] = parts;
  if (!payloadEncoded || !signatureEncoded) {
    return false;
  }

  const signatureBytes = base64UrlToBytes(signatureEncoded);
  if (!signatureBytes) {
    return false;
  }

  try {
    const encoder = new TextEncoder();
    const key = await importHmacKey();
    const signatureCopy = new Uint8Array(signatureBytes.length);
    signatureCopy.set(signatureBytes);

    const isSignatureValid = await crypto.subtle.verify(
      "HMAC",
      key,
      signatureCopy.buffer,
      encoder.encode(payloadEncoded)
    );

    if (!isSignatureValid) {
      return false;
    }

    const payloadBytes = base64UrlToBytes(payloadEncoded);
    if (!payloadBytes) {
      return false;
    }

    const payload = JSON.parse(
      new TextDecoder().decode(payloadBytes)
    ) as Partial<SessionPayload>;

    if (
      payload.role !== "admin" ||
      typeof payload.exp !== "number" ||
      payload.exp <= Math.floor(Date.now() / 1000)
    ) {
      return false;
    }

    return true;
  } catch {
    return false;
  }
}

export function getCookieFromHeader(
  cookieHeader: string | null,
  cookieName: string
): string | null {
  if (!cookieHeader) return null;

  const pairs = cookieHeader.split(";");
  for (const pair of pairs) {
    const idx = pair.indexOf("=");
    if (idx === -1) continue;
    const key = pair.slice(0, idx).trim();
    if (key === cookieName) {
      const rawValue = pair.slice(idx + 1).trim();
      try {
        return decodeURIComponent(rawValue);
      } catch {
        return rawValue;
      }
    }
  }
  return null;
}

export async function isRequestAuthenticated(request: Request): Promise<boolean> {
  const cookieValue = getCookieFromHeader(
    request.headers.get("cookie"),
    ADMIN_SESSION_COOKIE_NAME
  );
  return verifySessionCookie(cookieValue);
}

/**
 * Guard helper for protected API routes.
 * Returns a `401 Unauthorized` NextResponse when unauthenticated, or `null` when valid.
 */
export async function requireAdminAuth(
  request: Request
): Promise<NextResponse | null> {
  const authenticated = await isRequestAuthenticated(request);
  if (!authenticated) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }
  return null;
}

export function buildSessionCookieConfig(value: string) {
  return {
    name: ADMIN_SESSION_COOKIE_NAME,
    value,
    httpOnly: true,
    sameSite: "lax" as const,
    secure: process.env.NODE_ENV === "production",
    path: "/",
    maxAge: SESSION_MAX_AGE_SECONDS,
  };
}

export function buildClearedSessionCookieConfig() {
  return {
    name: ADMIN_SESSION_COOKIE_NAME,
    value: "",
    httpOnly: true,
    sameSite: "lax" as const,
    secure: process.env.NODE_ENV === "production",
    path: "/",
    maxAge: 0,
  };
}
