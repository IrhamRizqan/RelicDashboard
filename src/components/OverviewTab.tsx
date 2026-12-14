"use client";

import { useState } from "react";
import { Play, Square, RotateCw, Terminal, Activity } from "lucide-react";

interface ServerStatus {
  connected: boolean;
  running: boolean;
  pid: number | null;
  uptimeSec: number;
  host: {
    platform: string;
    cpus: number;
    memUsedPct: number;
    loadAvg: number;
  } | null;
  logs: string[];
  message?: string;
}

interface AnalyticsSummary {
  totalPlayers: number;
  totalGems: number;
  totalRebirths: number;
  totalWlsBurned: number;
  totalGodlyDrops: number;
  totalCustomItems: number;
}

export function OverviewTab({
  server,
  summary,
  activeEvent,
  onRefresh,
}: {
  server: ServerStatus | null;
  summary: AnalyticsSummary | null;
  activeEvent: { display_name: string; xp_multiplier: number; luck_bonus: number } | null;
  onRefresh: () => void;
}) {
  const [busy, setBusy] = useState(false);
  const [notice, setNotice] = useState<string | null>(null);

  async function sendControl(action: "start" | "stop" | "restart") {
    setBusy(true);
    setNotice(null);
    try {
      const res = await fetch("/api/server", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ action }),
      });
      const data = await res.json();
      if (!res.ok) {
        setNotice(data.message || "Failed to execute server action.");
      } else {
        setNotice(`Server ${action} command sent.`);
        setTimeout(onRefresh, 700);
      }
    } catch {
      setNotice("Network error reaching dashboard API.");
    } finally {
      setBusy(false);
    }
  }

  const formatUptime = (sec: number) => {
    const h = Math.floor(sec / 3600);
    const m = Math.floor((sec % 3600) / 60);
    const s = sec % 60;
    return `${h}h ${m}m ${s}s`;
  };

  return (
    <div className="space-y-10">
      {/* Server Control Panel */}
      <section className="rounded-lg border border-[#e5e7eb] bg-white p-6">
        <div className="flex flex-col gap-6 md:flex-row md:items-center md:justify-between">
          <div className="space-y-1">
            <div className="flex items-center gap-3">
              <span
                className={`inline-block h-2.5 w-2.5 rounded-full ${
                  server?.running ? "bg-[#16a34a]" : "bg-[#d92d20]"
                }`}
              />
              <h2 className="font-display text-[24px] leading-[28px] font-normal text-[#202020]">
                {server?.running ? "RelicGT Server Online" : "RelicGT Server Offline"}
              </h2>
            </div>
            <p className="text-[14px] text-[#525252]">
              {server?.connected
                ? `PID ${server.pid ?? "—"} · Uptime ${formatUptime(server.uptimeSec)} · Host RAM ${
                    server.host?.memUsedPct ?? 0
                  }%`
                : server?.message || "Start `npm run bridge` on Windows to enable remote server control."}
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-3">
            <button
              onClick={() => sendControl("start")}
              disabled={busy || server?.running}
              className="inline-flex h-10 items-center gap-2 rounded bg-[#202020] px-4 text-[14px] text-white transition hover:bg-[#333333] disabled:cursor-not-allowed disabled:opacity-40"
            >
              <Play className="h-4 w-4" /> Start Server
            </button>
            <button
              onClick={() => sendControl("restart")}
              disabled={busy || !server?.connected}
              className="inline-flex h-10 items-center gap-2 rounded border border-[#e5e7eb] bg-white px-4 text-[14px] text-[#202020] transition hover:border-[#202020] disabled:cursor-not-allowed disabled:opacity-40"
            >
              <RotateCw className="h-4 w-4" /> Restart
            </button>
            <button
              onClick={() => sendControl("stop")}
              disabled={busy || !server?.running}
              className="inline-flex h-10 items-center gap-2 rounded border border-[#e5e7eb] bg-white px-4 text-[14px] text-[#d92d20] transition hover:border-[#d92d20] disabled:cursor-not-allowed disabled:opacity-40"
            >
              <Square className="h-4 w-4" /> Stop
            </button>
          </div>
        </div>
        {notice && <p className="mt-4 text-[13px] text-[#ff682c]">{notice}</p>}
      </section>

      {/* KPI Summary Grid */}
      <section className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {[
          { label: "Registered Players", value: summary?.totalPlayers ?? 0, sub: "MariaDB peer accounts" },
          { label: "Total Rebirths", value: summary?.totalRebirths ?? 0, sub: "Level 125 ascensions" },
          {
            label: "WLs Burned",
            value: Number(summary?.totalWlsBurned ?? 0).toLocaleString(),
            sub: "Rebirth economy sink",
          },
          { label: "Godly / UE Drops", value: summary?.totalGodlyDrops ?? 0, sub: "10x rarity rolls" },
          { label: "Custom Items", value: summary?.totalCustomItems ?? 0, sub: "Server-side overlays" },
          {
            label: "Active Event",
            value: activeEvent ? activeEvent.display_name : "None",
            sub: activeEvent
              ? `${activeEvent.xp_multiplier}x XP · +${activeEvent.luck_bonus}x Luck`
              : "Auto calendar / standby",
            accent: Boolean(activeEvent),
          },
        ].map((kpi) => (
          <div key={kpi.label} className="rounded-lg border border-[#e5e7eb] bg-white p-5">
            <p className="text-[12px] text-[#6b7280]">{kpi.label}</p>
            <p
              className={`mt-2 font-display text-[32px] leading-[38px] font-normal tracking-tight ${
                kpi.accent ? "text-[#ff682c]" : "text-[#202020]"
              }`}
            >
              {kpi.value}
            </p>
            <p className="mt-1 text-[12px] text-[#6b7280]">{kpi.sub}</p>
          </div>
        ))}
      </section>

      {/* Live Console Stream */}
      <section className="rounded-lg border border-[#e5e7eb] bg-white p-6">
        <div className="mb-4 flex items-center justify-between">
          <div className="flex items-center gap-2">
            <Terminal className="h-4 w-4 text-[#ff682c]" />
            <h3 className="font-display text-[18px] font-normal text-[#202020]">Live Server Console</h3>
          </div>
          <button
            onClick={onRefresh}
            className="inline-flex items-center gap-1.5 text-[13px] text-[#202020] underline-offset-4 hover:underline"
          >
            <Activity className="h-3.5 w-3.5" /> Refresh
          </button>
        </div>
        <div className="max-h-72 overflow-y-auto rounded bg-[#202020] p-4 font-mono text-[12px] leading-5 text-[#f5f5f5]">
          {server?.logs && server.logs.length > 0 ? (
            server.logs.map((line, i) => <div key={i}>{line}</div>)
          ) : (
            <div className="text-[#9ca3af]">No console logs yet. Start RelicGT.exe via the control panel above.</div>
          )}
        </div>
      </section>
    </div>
  );
}
