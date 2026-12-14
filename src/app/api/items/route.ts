import { NextRequest, NextResponse } from "next/server";
import { getItemsIndex } from "@/lib/items-store";
import { checkRateLimit } from "@/lib/security";

export async function GET(req: NextRequest) {
  const limited = checkRateLimit(req, "items_search", 120, 60_000);
  if (limited) return limited;

  const q = (req.nextUrl.searchParams.get("q") || "").trim().toLowerCase();
  const page = Math.max(1, Number(req.nextUrl.searchParams.get("page") || "1") || 1);
  const limit = Math.min(60, Math.max(10, Number(req.nextUrl.searchParams.get("limit") || "24") || 24));

  const index = getItemsIndex();
  const isNumeric = /^\d+$/.test(q);

  const filtered = q
    ? index.items.filter((it) => {
        if (isNumeric && String(it.id) === q) return true;
        return it.name.toLowerCase().includes(q) || String(it.id).includes(q);
      })
    : index.items;

  const total = filtered.length;
  const start = (page - 1) * limit;
  const items = filtered.slice(start, start + limit);

  return NextResponse.json({
    version: index.version,
    totalInDat: index.count,
    totalMatched: total,
    page,
    limit,
    items,
  });
}
