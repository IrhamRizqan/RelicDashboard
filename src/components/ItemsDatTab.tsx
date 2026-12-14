"use client";

import { useEffect, useState } from "react";
import { Search } from "lucide-react";

interface DatItem {
  id: number;
  name: string;
  type: number;
  rarity: number;
  hits: number;
  tick: number;
  info: string;
}

export function ItemsDatTab() {
  const [query, setQuery] = useState("");
  const [page, setPage] = useState(1);
  const [items, setItems] = useState<DatItem[]>([]);
  const [meta, setMeta] = useState({ version: 0, totalInDat: 0, totalMatched: 0 });

  useEffect(() => {
    const t = setTimeout(async () => {
      const res = await fetch(`/api/items?q=${encodeURIComponent(query)}&page=${page}&limit=24`);
      if (res.ok) {
        const data = await res.json();
        setItems(data.items || []);
        setMeta({
          version: data.version || 0,
          totalInDat: data.totalInDat || 0,
          totalMatched: data.totalMatched || 0,
        });
      }
    }, 180);
    return () => clearTimeout(t);
  }, [query, page]);

  const totalPages = Math.max(1, Math.ceil(meta.totalMatched / 24));

  return (
    <div className="space-y-6">
      <section className="rounded-lg border border-[#e5e7eb] bg-white p-6">
        <div className="flex flex-col gap-4 md:flex-row md:items-center md:justify-between">
          <div>
            <h3 className="font-display text-[20px] font-normal text-[#202020]">items.dat Explorer</h3>
            <p className="text-[13px] text-[#6b7280]">
              Version {meta.version} · {meta.totalInDat.toLocaleString()} vanilla items loaded ·{" "}
              {meta.totalMatched.toLocaleString()} matched
            </p>
          </div>
          <div className="relative w-full md:w-80">
            <Search className="absolute top-2.5 left-3 h-4 w-4 text-[#9ca3af]" />
            <input
              type="text"
              value={query}
              onChange={(e) => {
                setPage(1);
                setQuery(e.target.value);
              }}
              placeholder="Search by item name or ID..."
              className="w-full rounded border border-[#e5e7eb] bg-white py-2 pr-3 pl-9 text-[14px] focus:border-[#202020] focus:outline-none"
            />
          </div>
        </div>
      </section>

      <section className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {items.map((it) => (
          <div key={it.id} className="rounded-lg border border-[#e5e7eb] bg-white p-4">
            <div className="flex items-start justify-between gap-2">
              <h4 className="font-medium text-[#202020]">{it.name}</h4>
              <span className="rounded-full bg-[#f5f5f5] px-2.5 py-0.5 font-mono text-[11px] text-[#525252]">
                #{it.id}
              </span>
            </div>
            <p className="mt-2 text-[12px] text-[#6b7280]">
              Rarity {it.rarity} · Hits {it.hits} · Type {it.type} · Grow {it.tick}s
            </p>
            {it.info && <p className="mt-2 line-clamp-2 text-[12px] text-[#525252]">{it.info}</p>}
          </div>
        ))}
      </section>

      <div className="flex items-center justify-between">
        <button
          type="button"
          disabled={page <= 1}
          onClick={() => setPage((p) => Math.max(1, p - 1))}
          className="h-10 rounded border border-[#e5e7eb] bg-white px-4 text-[14px] disabled:opacity-40"
        >
          Previous
        </button>
        <span className="text-[13px] text-[#6b7280]">
          Page {page} of {totalPages}
        </span>
        <button
          type="button"
          disabled={page >= totalPages}
          onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
          className="h-10 rounded border border-[#e5e7eb] bg-white px-4 text-[14px] disabled:opacity-40"
        >
          Next
        </button>
      </div>
    </div>
  );
}
