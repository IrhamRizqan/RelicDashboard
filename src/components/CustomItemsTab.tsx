"use client";

import { useEffect, useState } from "react";
import { Plus, Trash2, Search } from "lucide-react";

interface CustomItem {
  base_item_id: number;
  custom_name: string;
  rarity: number;
  drop_weight: number;
  min_rebirth: number;
  luck_bonus: number;
  xp_bonus: number;
  break_power: number;
  is_drop_enabled: number | boolean;
}

interface DatPick {
  id: number;
  name: string;
  rarity: number;
}

const RARITY_LABELS = ["Common", "Uncommon", "Rare", "Mythic", "Unimaginably Epic", "Godly"];

export function CustomItemsTab() {
  const [items, setItems] = useState<CustomItem[]>([]);
  const [form, setForm] = useState<CustomItem>({
    base_item_id: 242,
    custom_name: "Mythic World Lock",
    rarity: 3,
    drop_weight: 100,
    min_rebirth: 0,
    luck_bonus: 0,
    xp_bonus: 0,
    break_power: 0,
    is_drop_enabled: true,
  });
  const [pickerQuery, setPickerQuery] = useState("");
  const [pickerResults, setPickerResults] = useState<DatPick[]>([]);
  const [message, setMessage] = useState<string | null>(null);

  async function loadItems() {
    const res = await fetch("/api/custom-items");
    if (res.ok) {
      const data = await res.json();
      setItems(data.items || []);
    }
  }

  useEffect(() => {
    loadItems();
  }, []);

  useEffect(() => {
    const t = setTimeout(async () => {
      if (!pickerQuery.trim()) {
        setPickerResults([]);
        return;
      }
      const res = await fetch(`/api/items?q=${encodeURIComponent(pickerQuery)}&limit=10`);
      if (res.ok) {
        const data = await res.json();
        setPickerResults(data.items || []);
      }
    }, 200);
    return () => clearTimeout(t);
  }, [pickerQuery]);

  async function handleSave(e: React.FormEvent) {
    e.preventDefault();
    setMessage(null);
    const res = await fetch("/api/custom-items", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        ...form,
        base_item_id: Number(form.base_item_id),
        rarity: Number(form.rarity),
        drop_weight: Number(form.drop_weight),
        min_rebirth: Number(form.min_rebirth),
        luck_bonus: Number(form.luck_bonus),
        xp_bonus: Number(form.xp_bonus),
        break_power: Number(form.break_power),
        is_drop_enabled: Boolean(form.is_drop_enabled),
      }),
    });
    const data = await res.json();
    if (res.ok) {
      setMessage("Custom item saved to MariaDB.");
      loadItems();
    } else {
      setMessage(data.message || "Failed to save.");
    }
  }

  async function handleDelete(id: number) {
    const res = await fetch(`/api/custom-items?id=${id}`, { method: "DELETE" });
    if (res.ok) {
      setMessage(`Deleted custom item #${id}.`);
      loadItems();
    }
  }

  return (
    <div className="space-y-10">
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
        {/* Form */}
        <form
          onSubmit={handleSave}
          className="space-y-4 rounded-lg border border-[#e5e7eb] bg-white p-6 lg:col-span-7"
        >
          <h3 className="font-display text-[20px] font-normal text-[#202020]">Custom Item Studio</h3>
          <p className="text-[13px] text-[#6b7280]">
            Overlay server-side RPG metadata onto vanilla items.dat IDs without modifying client files.
          </p>

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div>
              <label className="mb-1 block text-[12px] text-[#525252]">Base Item ID</label>
              <input
                type="number"
                min={1}
                max={32767}
                value={form.base_item_id}
                onChange={(e) => setForm({ ...form, base_item_id: Number(e.target.value) })}
                className="w-full rounded border border-[#e5e7eb] bg-white px-3 py-2 text-[14px] focus:border-[#202020] focus:outline-none"
              />
            </div>
            <div>
              <label className="mb-1 block text-[12px] text-[#525252]">Custom Display Name</label>
              <input
                type="text"
                maxLength={64}
                value={form.custom_name}
                onChange={(e) => setForm({ ...form, custom_name: e.target.value })}
                className="w-full rounded border border-[#e5e7eb] bg-white px-3 py-2 text-[14px] focus:border-[#202020] focus:outline-none"
              />
            </div>
            <div>
              <label className="mb-1 block text-[12px] text-[#525252]">Rarity Tier</label>
              <select
                value={form.rarity}
                onChange={(e) => setForm({ ...form, rarity: Number(e.target.value) })}
                className="w-full rounded border border-[#e5e7eb] bg-white px-3 py-2 text-[14px] focus:border-[#202020] focus:outline-none"
              >
                {RARITY_LABELS.map((lbl, idx) => (
                  <option key={lbl} value={idx}>
                    {idx} - {lbl}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="mb-1 block text-[12px] text-[#525252]">Drop Weight</label>
              <input
                type="number"
                min={1}
                value={form.drop_weight}
                onChange={(e) => setForm({ ...form, drop_weight: Number(e.target.value) })}
                className="w-full rounded border border-[#e5e7eb] bg-white px-3 py-2 text-[14px] focus:border-[#202020] focus:outline-none"
              />
            </div>
            <div>
              <label className="mb-1 block text-[12px] text-[#525252]">Min Rebirth</label>
              <input
                type="number"
                min={0}
                value={form.min_rebirth}
                onChange={(e) => setForm({ ...form, min_rebirth: Number(e.target.value) })}
                className="w-full rounded border border-[#e5e7eb] bg-white px-3 py-2 text-[14px] focus:border-[#202020] focus:outline-none"
              />
            </div>
            <div>
              <label className="mb-1 block text-[12px] text-[#525252]">Luck / XP Bonus</label>
              <div className="flex gap-2">
                <input
                  type="number"
                  step="0.1"
                  value={form.luck_bonus}
                  onChange={(e) => setForm({ ...form, luck_bonus: Number(e.target.value) })}
                  placeholder="Luck"
                  className="w-1/2 rounded border border-[#e5e7eb] bg-white px-3 py-2 text-[14px] focus:border-[#202020] focus:outline-none"
                />
                <input
                  type="number"
                  step="0.1"
                  value={form.xp_bonus}
                  onChange={(e) => setForm({ ...form, xp_bonus: Number(e.target.value) })}
                  placeholder="XP"
                  className="w-1/2 rounded border border-[#e5e7eb] bg-white px-3 py-2 text-[14px] focus:border-[#202020] focus:outline-none"
                />
              </div>
            </div>
          </div>

          <label className="flex items-center gap-2 text-[13px] text-[#202020]">
            <input
              type="checkbox"
              checked={Boolean(form.is_drop_enabled)}
              onChange={(e) => setForm({ ...form, is_drop_enabled: e.target.checked })}
              className="accent-[#ff682c]"
            />
            Enable Drop in 10x Rarity Pool
          </label>

          <div className="flex items-center gap-4 pt-2">
            <button
              type="submit"
              className="inline-flex h-10 items-center gap-2 rounded bg-[#202020] px-4 text-[14px] text-white hover:bg-[#333333]"
            >
              <Plus className="h-4 w-4" /> Save Custom Item
            </button>
            {message && <span className="text-[13px] text-[#ff682c]">{message}</span>}
          </div>
        </form>

        {/* items.dat Quick Picker */}
        <div className="rounded-lg border border-[#e5e7eb] bg-white p-6 lg:col-span-5">
          <h4 className="font-display text-[16px] font-normal text-[#202020]">Pick from items.dat</h4>
          <p className="mt-1 text-[12px] text-[#6b7280]">Search vanilla items to prefill Base Item ID.</p>
          <div className="relative mt-3">
            <Search className="absolute top-2.5 left-3 h-4 w-4 text-[#9ca3af]" />
            <input
              type="text"
              value={pickerQuery}
              onChange={(e) => setPickerQuery(e.target.value)}
              placeholder="Search item name or ID..."
              className="w-full rounded border border-[#e5e7eb] bg-white py-2 pr-3 pl-9 text-[14px] focus:border-[#202020] focus:outline-none"
            />
          </div>
          <div className="mt-3 max-h-64 space-y-1.5 overflow-y-auto">
            {pickerResults.map((it) => (
              <button
                key={it.id}
                type="button"
                onClick={() => setForm({ ...form, base_item_id: it.id, custom_name: it.name })}
                className="flex w-full items-center justify-between rounded border border-[#e5e7eb] px-3 py-2 text-left text-[13px] hover:border-[#ff682c]"
              >
                <span className="font-medium text-[#202020]">{it.name}</span>
                <span className="text-[#6b7280]">ID {it.id}</span>
              </button>
            ))}
            {pickerQuery && pickerResults.length === 0 && (
              <p className="text-[13px] text-[#6b7280]">No items matched.</p>
            )}
          </div>
        </div>
      </div>

      {/* Existing Custom Items Table */}
      <section className="rounded-lg border border-[#e5e7eb] bg-white p-6">
        <h3 className="font-display text-[18px] font-normal text-[#202020]">Configured Custom Items</h3>
        <div className="mt-4 overflow-x-auto">
          <table className="w-full text-left text-[13px]">
            <thead className="border-b border-[#e5e7eb] text-[#6b7280]">
              <tr>
                <th className="py-2 pr-4 font-normal">ID</th>
                <th className="py-2 pr-4 font-normal">Name</th>
                <th className="py-2 pr-4 font-normal">Rarity</th>
                <th className="py-2 pr-4 font-normal">Weight</th>
                <th className="py-2 pr-4 font-normal">Min R</th>
                <th className="py-2 pr-4 font-normal">Drop</th>
                <th className="py-2 font-normal">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#e5e7eb]">
              {items.map((it) => (
                <tr key={it.base_item_id}>
                  <td className="py-2.5 pr-4 font-mono">{it.base_item_id}</td>
                  <td className="py-2.5 pr-4 font-medium">{it.custom_name}</td>
                  <td className="py-2.5 pr-4">{RARITY_LABELS[it.rarity] ?? it.rarity}</td>
                  <td className="py-2.5 pr-4">{it.drop_weight}</td>
                  <td className="py-2.5 pr-4">R{it.min_rebirth}</td>
                  <td className="py-2.5 pr-4">{it.is_drop_enabled ? "Active" : "Paused"}</td>
                  <td className="py-2.5">
                    <div className="flex items-center gap-3">
                      <button
                        type="button"
                        onClick={() => setForm(it)}
                        className="text-[12px] text-[#202020] underline"
                      >
                        Edit
                      </button>
                      <button
                        type="button"
                        onClick={() => handleDelete(it.base_item_id)}
                        className="text-[#d92d20] hover:opacity-75"
                      >
                        <Trash2 className="h-4 w-4" />
                      </button>
                    </div>
                  </td>
                </tr>
              ))}
              {items.length === 0 && (
                <tr>
                  <td colSpan={7} className="py-4 text-[#6b7280]">
                    No custom items created yet.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </section>
    </div>
  );
}
