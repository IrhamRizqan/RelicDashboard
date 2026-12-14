"use client";

import { useEffect, useState } from "react";
import { Sparkles, Check } from "lucide-react";

interface EventConfig {
  event_key: string;
  display_name: string;
  holiday_id: number;
  weather_id: number;
  theme_string: string;
  greeting_text: string;
  xp_multiplier: number;
  luck_bonus: number;
  drop_items_csv: string;
  is_active: number | boolean;
}

const WEATHER_OPTIONS = [
  { id: 0, label: "0 - Sunny (Default)" },
  { id: 11, label: "11 - Snowy (Winterfest)" },
  { id: 36, label: "36 - Valentine's Hearts" },
  { id: 35, label: "35 - Autumn (Harvest)" },
  { id: 37, label: "37 - St. Paddy's" },
  { id: 1, label: "1 - Beach (Summerfest)" },
  { id: 18, label: "18 - Party (Carnival)" },
  { id: 8, label: "8 - Spooky (Halloween)" },
];

export function EventsTab() {
  const [events, setEvents] = useState<EventConfig[]>([]);
  const [form, setForm] = useState<EventConfig>({
    event_key: "winterfest",
    display_name: "Winterfest",
    holiday_id: 12,
    weather_id: 11,
    theme_string: "winterfest-theme",
    greeting_text: "Happy Winterfest! +15% Bonus XP & Winter Gift Box drops active!",
    xp_multiplier: 1.15,
    luck_bonus: 0,
    drop_items_csv: "Holiday Gift Box,Winter Gift,Snowball",
    is_active: false,
  });
  const [msg, setMsg] = useState<string | null>(null);

  async function loadEvents() {
    const res = await fetch("/api/events");
    if (res.ok) {
      const data = await res.json();
      setEvents(data.events || []);
    }
  }

  useEffect(() => {
    loadEvents();
  }, []);

  async function saveEvent(payload: EventConfig) {
    setMsg(null);
    const res = await fetch("/api/events", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        ...payload,
        holiday_id: Number(payload.holiday_id),
        weather_id: Number(payload.weather_id),
        xp_multiplier: Number(payload.xp_multiplier),
        luck_bonus: Number(payload.luck_bonus),
        is_active: Boolean(payload.is_active),
      }),
    });
    const data = await res.json();
    if (res.ok) {
      setMsg(`Saved event "${payload.display_name}".`);
      loadEvents();
    } else {
      setMsg(data.message || "Failed to save event.");
    }
  }

  return (
    <div className="space-y-10">
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
        {/* Event List */}
        <div className="space-y-3 lg:col-span-6">
          <h3 className="font-display text-[20px] font-normal text-[#202020]">Seasonal & Custom Events</h3>
          {events.map((ev) => {
            const active = Boolean(ev.is_active);
            return (
              <div
                key={ev.event_key}
                className={`rounded-lg border bg-white p-4 ${
                  active ? "border-[#ff682c]" : "border-[#e5e7eb]"
                }`}
              >
                <div className="flex items-start justify-between gap-3">
                  <div>
                    <div className="flex items-center gap-2">
                      <span className="font-medium text-[#202020]">{ev.display_name}</span>
                      {active && (
                        <span className="rounded-full bg-[#ff682c]/10 px-2.5 py-0.5 text-[11px] font-medium text-[#ff682c]">
                          Active
                        </span>
                      )}
                    </div>
                    <p className="mt-1 text-[12px] text-[#6b7280]">
                      Weather #{ev.weather_id} · {ev.xp_multiplier}x XP · +{ev.luck_bonus}x Luck
                    </p>
                    <p className="mt-1 text-[12px] text-[#525252]">Drops: {ev.drop_items_csv || "None"}</p>
                  </div>
                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={() => setForm(ev)}
                      className="rounded border border-[#e5e7eb] px-3 py-1.5 text-[12px] hover:border-[#202020]"
                    >
                      Edit
                    </button>
                    <button
                      type="button"
                      onClick={() => saveEvent({ ...ev, is_active: !active })}
                      className={`inline-flex items-center gap-1 rounded px-3 py-1.5 text-[12px] ${
                        active ? "bg-[#f5f5f5] text-[#202020]" : "bg-[#202020] text-white"
                      }`}
                    >
                      <Check className="h-3.5 w-3.5" /> {active ? "Disable" : "Activate"}
                    </button>
                  </div>
                </div>
              </div>
            );
          })}
        </div>

        {/* Event Editor */}
        <form
          onSubmit={(e) => {
            e.preventDefault();
            saveEvent(form);
          }}
          className="space-y-4 rounded-lg border border-[#e5e7eb] bg-white p-6 lg:col-span-6"
        >
          <h3 className="font-display text-[20px] font-normal text-[#202020]">Create / Edit Event</h3>
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div>
              <label className="mb-1 block text-[12px] text-[#525252]">Event Key (a-z, 0-9, _)</label>
              <input
                type="text"
                value={form.event_key}
                onChange={(e) => setForm({ ...form, event_key: e.target.value })}
                className="w-full rounded border border-[#e5e7eb] px-3 py-2 font-mono text-[13px]"
              />
            </div>
            <div>
              <label className="mb-1 block text-[12px] text-[#525252]">Display Name</label>
              <input
                type="text"
                value={form.display_name}
                onChange={(e) => setForm({ ...form, display_name: e.target.value })}
                className="w-full rounded border border-[#e5e7eb] px-3 py-2 text-[14px]"
              />
            </div>
            <div>
              <label className="mb-1 block text-[12px] text-[#525252]">Weather Vibes</label>
              <select
                value={form.weather_id}
                onChange={(e) => setForm({ ...form, weather_id: Number(e.target.value) })}
                className="w-full rounded border border-[#e5e7eb] bg-white px-3 py-2 text-[14px]"
              >
                {WEATHER_OPTIONS.map((w) => (
                  <option key={w.id} value={w.id}>
                    {w.label}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="mb-1 block text-[12px] text-[#525252]">Client UI Theme</label>
              <input
                type="text"
                value={form.theme_string}
                onChange={(e) => setForm({ ...form, theme_string: e.target.value })}
                placeholder="winterfest-theme"
                className="w-full rounded border border-[#e5e7eb] px-3 py-2 text-[14px]"
              />
            </div>
            <div>
              <label className="mb-1 block text-[12px] text-[#525252]">XP Multiplier</label>
              <input
                type="number"
                step="0.05"
                value={form.xp_multiplier}
                onChange={(e) => setForm({ ...form, xp_multiplier: Number(e.target.value) })}
                className="w-full rounded border border-[#e5e7eb] px-3 py-2 text-[14px]"
              />
            </div>
            <div>
              <label className="mb-1 block text-[12px] text-[#525252]">Luck Bonus (+x)</label>
              <input
                type="number"
                step="0.1"
                value={form.luck_bonus}
                onChange={(e) => setForm({ ...form, luck_bonus: Number(e.target.value) })}
                className="w-full rounded border border-[#e5e7eb] px-3 py-2 text-[14px]"
              />
            </div>
          </div>

          <div>
            <label className="mb-1 block text-[12px] text-[#525252]">Greeting Banner Text</label>
            <input
              type="text"
              value={form.greeting_text}
              onChange={(e) => setForm({ ...form, greeting_text: e.target.value })}
              className="w-full rounded border border-[#e5e7eb] px-3 py-2 text-[14px]"
            />
          </div>

          <div>
            <label className="mb-1 block text-[12px] text-[#525252]">Event Drop Items (CSV)</label>
            <input
              type="text"
              value={form.drop_items_csv}
              onChange={(e) => setForm({ ...form, drop_items_csv: e.target.value })}
              className="w-full rounded border border-[#e5e7eb] px-3 py-2 text-[14px]"
            />
          </div>

          <label className="flex items-center gap-2 text-[13px]">
            <input
              type="checkbox"
              checked={Boolean(form.is_active)}
              onChange={(e) => setForm({ ...form, is_active: e.target.checked })}
              className="accent-[#ff682c]"
            />
            Set as Active Event
          </label>

          <div className="flex items-center gap-4 pt-2">
            <button
              type="submit"
              className="inline-flex h-10 items-center gap-2 rounded bg-[#202020] px-4 text-[14px] text-white hover:bg-[#333333]"
            >
              <Sparkles className="h-4 w-4" /> Save Event
            </button>
            {msg && <span className="text-[13px] text-[#ff682c]">{msg}</span>}
          </div>
        </form>
      </div>
    </div>
  );
}
