"use client";

interface AnalyticsData {
  leaderboards: {
    topRebirths: Array<{ growid: string; rebirth_count: number; level: number; staff_role: number }>;
    topGodly: Array<{ growid: string; godly_drops_found: number; rebirth_count: number }>;
    topBurners: Array<{ growid: string; total_wls_sacrificed: number; rebirth_count: number }>;
  };
  roleDistribution: Array<{ staff_role: number; total: number }>;
  auditLogs: Array<{
    id: number;
    actor_name: string;
    action_type: string;
    details: string;
    created_at: string;
  }>;
}

const ROLE_NAMES: Record<number, string> = {
  0: "Player",
  1: "Moderator",
  2: "Admin",
  3: "Associate",
  4: "Owner",
};

export function AnalyticsTab({ data }: { data: AnalyticsData | null }) {
  if (!data) {
    return (
      <div className="rounded-lg border border-[#e5e7eb] bg-white p-6 text-[14px] text-[#6b7280]">
        Loading MariaDB analytics...
      </div>
    );
  }

  const maxRoleCount = Math.max(1, ...data.roleDistribution.map((r) => Number(r.total)));

  return (
    <div className="space-y-10">
      {/* Leaderboards */}
      <section className="grid grid-cols-1 gap-4 lg:grid-cols-3">
        <div className="rounded-lg border border-[#e5e7eb] bg-white p-5">
          <h3 className="font-display text-[18px] font-normal text-[#202020]">Top Rebirths</h3>
          <div className="mt-4 space-y-2.5">
            {data.leaderboards.topRebirths.map((row, idx) => (
              <div key={row.growid} className="flex items-center justify-between text-[14px]">
                <span className="text-[#202020]">
                  <span className="mr-2 text-[#6b7280]">#{idx + 1}</span>
                  {row.growid}
                </span>
                <span className="font-medium text-[#ff682c]">
                  R{row.rebirth_count} · Lv {row.level}
                </span>
              </div>
            ))}
            {data.leaderboards.topRebirths.length === 0 && (
              <p className="text-[13px] text-[#6b7280]">No progression records yet.</p>
            )}
          </div>
        </div>

        <div className="rounded-lg border border-[#e5e7eb] bg-white p-5">
          <h3 className="font-display text-[18px] font-normal text-[#202020]">Godly Hunters</h3>
          <div className="mt-4 space-y-2.5">
            {data.leaderboards.topGodly.map((row, idx) => (
              <div key={row.growid} className="flex items-center justify-between text-[14px]">
                <span className="text-[#202020]">
                  <span className="mr-2 text-[#6b7280]">#{idx + 1}</span>
                  {row.growid}
                </span>
                <span className="text-[#202020]">{row.godly_drops_found} drops</span>
              </div>
            ))}
            {data.leaderboards.topGodly.length === 0 && (
              <p className="text-[13px] text-[#6b7280]">No godly drops recorded yet.</p>
            )}
          </div>
        </div>

        <div className="rounded-lg border border-[#e5e7eb] bg-white p-5">
          <h3 className="font-display text-[18px] font-normal text-[#202020]">Top WL Burners</h3>
          <div className="mt-4 space-y-2.5">
            {data.leaderboards.topBurners.map((row, idx) => (
              <div key={row.growid} className="flex items-center justify-between text-[14px]">
                <span className="text-[#202020]">
                  <span className="mr-2 text-[#6b7280]">#{idx + 1}</span>
                  {row.growid}
                </span>
                <span className="text-[#202020]">{Number(row.total_wls_sacrificed).toLocaleString()} WLs</span>
              </div>
            ))}
            {data.leaderboards.topBurners.length === 0 && (
              <p className="text-[13px] text-[#6b7280]">No WL sacrifices yet.</p>
            )}
          </div>
        </div>
      </section>

      {/* Role Distribution */}
      <section className="rounded-lg border border-[#e5e7eb] bg-white p-6">
        <h3 className="font-display text-[18px] font-normal text-[#202020]">Role Distribution</h3>
        <div className="mt-5 space-y-3">
          {data.roleDistribution.map((r) => {
            const pct = Math.round((Number(r.total) / maxRoleCount) * 100);
            return (
              <div key={r.staff_role} className="space-y-1">
                <div className="flex justify-between text-[13px]">
                  <span>{ROLE_NAMES[r.staff_role] ?? `Role #${r.staff_role}`}</span>
                  <span className="text-[#6b7280]">{r.total} accounts</span>
                </div>
                <div className="h-2 w-full overflow-hidden rounded-full bg-[#f5f5f5]">
                  <div className="h-full bg-[#ff682c]" style={{ width: `${pct}%` }} />
                </div>
              </div>
            );
          })}
        </div>
      </section>

      {/* Audit Log */}
      <section className="rounded-lg border border-[#e5e7eb] bg-white p-6">
        <h3 className="font-display text-[18px] font-normal text-[#202020]">Recent Audit Log</h3>
        <div className="mt-4 overflow-x-auto">
          <table className="w-full text-left text-[13px]">
            <thead className="border-b border-[#e5e7eb] text-[#6b7280]">
              <tr>
                <th className="py-2 pr-4 font-normal">Actor</th>
                <th className="py-2 pr-4 font-normal">Action</th>
                <th className="py-2 pr-4 font-normal">Details</th>
                <th className="py-2 font-normal">Time</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#e5e7eb]">
              {data.auditLogs.map((log) => (
                <tr key={log.id}>
                  <td className="py-2.5 pr-4 font-medium">{log.actor_name}</td>
                  <td className="py-2.5 pr-4">
                    <span className="rounded-full bg-[#f5f5f5] px-2.5 py-0.5 text-[11px]">{log.action_type}</span>
                  </td>
                  <td className="py-2.5 pr-4 font-mono text-[12px] text-[#525252]">{log.details}</td>
                  <td className="py-2.5 text-[#6b7280]">{new Date(log.created_at).toLocaleString()}</td>
                </tr>
              ))}
              {data.auditLogs.length === 0 && (
                <tr>
                  <td colSpan={4} className="py-4 text-[#6b7280]">
                    Audit log is currently empty.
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
