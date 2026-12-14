import { NextRequest, NextResponse } from "next/server";

type Bucket = { count: number; resetAt: number };
const buckets = new Map<string, Bucket>();

export function getClientIp(req: NextRequest): string {
  const fwd = req.headers.get("x-forwarded-for");
  if (fwd) return fwd.split(",")[0]?.trim() || "unknown";
  return req.headers.get("x-real-ip") || "127.0.0.1";
}

export function checkRateLimit(
  req: NextRequest,
  scope: string,
  limit = 60,
  windowMs = 60_000
): NextResponse | null {
  const ip = getClientIp(req);
  const key = `${scope}:${ip}`;
  const now = Date.now();
  const current = buckets.get(key);

  if (!current || now >= current.resetAt) {
    buckets.set(key, { count: 1, resetAt: now + windowMs });
    return null;
  }

  if (current.count >= limit) {
    const retryAfter = Math.max(1, Math.ceil((current.resetAt - now) / 1000));
    return NextResponse.json(
      { error: "RATE_LIMITED", message: "Too many requests. Please slow down." },
      { status: 429, headers: { "Retry-After": String(retryAfter) } }
    );
  }

  current.count += 1;
  return null;
}

export function jsonError(code: string, message: string, status = 400): NextResponse {
  return NextResponse.json({ error: code, message }, { status });
}

export function isAllowedBridgeUrl(rawUrl: string): boolean {
  try {
    const parsed = new URL(rawUrl);
    if (parsed.protocol === "https:") return true;
    if (
      parsed.protocol === "http:" &&
      (parsed.hostname === "127.0.0.1" || parsed.hostname === "localhost")
    ) {
      return true;
    }
    return false;
  } catch {
    return false;
  }
}

export async function callBridge(path: string, method: "GET" | "POST" = "GET") {
  const bridgeUrl = process.env.BRIDGE_URL || "http://127.0.0.1:4000";
  const secret = process.env.BRIDGE_SECRET || "";

  if (!isAllowedBridgeUrl(bridgeUrl)) {
    throw new Error("INVALID_BRIDGE_URL");
  }

  const target = new URL(path, bridgeUrl).toString();
  const res = await fetch(target, {
    method,
    headers: { "X-Bridge-Secret": secret },
    cache: "no-store",
    signal: AbortSignal.timeout(4000),
  });

  if (!res.ok) {
    throw new Error(`BRIDGE_HTTP_${res.status}`);
  }
  return res.json();
}
