"use client";

import { useCallback, useEffect, useState } from "react";
import { OverviewTab } from "@/components/OverviewTab";
import { AnalyticsTab } from "@/components/AnalyticsTab";
import { CustomItemsTab } from "@/components/CustomItemsTab";
import { RolesTab } from "@/components/RolesTab";
import { EventsTab } from "@/components/EventsTab";
import { ItemsDatTab } from "@/components/ItemsDatTab";

type TabId = "overview" | "analytics" | "custom-items" | "roles" | "events" | "items";

const TABS: Array<{ id: TabId; label: string }> = [
  { id: "overview", label: "Overview" },
  { id: "analytics", label: "Analytics" },
  { id: "custom-items", label: "Custom Items" },
  { id: "roles", label: "Roles" },
  { id: "events", label: "Events" },
  { id: "items", label: "items.dat" },
];

export default function DashboardPage() {
  const [tab, setTab] = useState<TabId>("overview");
  const [server, setServer] = useState<any>(null);
  const [analytics, setAnalytics] = useState<any>(null);

  const refreshAll = useCallback(async () => {
    const [srvRes, anaRes] = await Promise.all([
      fetch("/api/server", { cache: "no-store" }),
      fetch("/api/analytics", { cache: "no-store" }),
    ]);
    if (srvRes.ok) setServer(await srvRes.json());
    if (anaRes.ok) setAnalytics(await anaRes.json());
  }, []);

  useEffect(() => {
    refreshAll();
    const timer = setInterval(refreshAll, 10000);
    return () => clearInterval(timer);
  }, [refreshAll]);

  return (
    <div className="min-h-screen bg-[#f5f5f5]">
      <div className="mx-auto max-w-6xl px-6 py-10 md:px-10 md:py-16">
        {/* Editorial Header */}
        <header className="mb-10 flex flex-col gap-6 border-b border-[#e5e7eb] pb-8 md:flex-row md:items-end md:justify-between">
          <div>
            <p className="text-[13px] font-medium text-[#ff682c]">RelicGT Operations</p>
            <h1 className="mt-2 font-display text-[42px] leading-[48px] font-normal tracking-tight text-[#202020] md:text-[48px] md:leading-[56px]">
              Server &amp; RPG Studio
            </h1>
          </div>

          {/* Pill Chip Navigation */}
          <nav className="flex flex-wrap gap-2">
            {TABS.map((t) => {
              const active = tab === t.id;
              return (
                <button
                  key={t.id}
                  type="button"
                  onClick={() => setTab(t.id)}
                  className={`rounded-full px-4 py-2 text-[14px] transition ${
                    active
                      ? "bg-[#202020] text-white"
                      : "border border-[#e5e7eb] bg-white text-[#202020] hover:border-[#202020]"
                  }`}
                >
                  {t.label}
                </button>
              );
            })}
          </nav>
        </header>

        {/* Active View */}
        <main>
          {tab === "overview" && (
            <OverviewTab
              server={server}
              summary={analytics?.summary ?? null}
              activeEvent={analytics?.activeEvent ?? null}
              onRefresh={refreshAll}
            />
          )}
          {tab === "analytics" && <AnalyticsTab data={analytics} />}
          {tab === "custom-items" && <CustomItemsTab />}
          {tab === "roles" && <RolesTab />}
          {tab === "events" && <EventsTab />}
          {tab === "items" && <ItemsDatTab />}
        </main>
      </div>
    </div>
  );
}
