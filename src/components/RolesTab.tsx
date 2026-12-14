"use client";

import { useEffect, useState } from "react";
import { Shield, UserCheck } from "lucide-react";

interface RoleDef {
  role_id: number;
  name: string;
  prefix: string;
  style_preset: string;
  color_codes: string;
  permissions_json: string;
}

interface StaffMember {
  uid: number;
  growid: string;
  staff_role: number;
  level: number;
  rebirth_count: number;
}

const PRESETS: Record<string, { label: string; codes: string; previewClass: string }> = {
  ocean_breeze: {
    label: "Ocean Breeze (Owner)",
    codes: "`1,`c,`3,`^,`2",
    previewClass: "bg-gradient-to-r from-blue-500 via-cyan-400 to-emerald-400 bg-clip-text text-transparent",
  },
  berry_pop: {
    label: "Berry Pop (Associate)",
    codes: "`#,`5,`p,`c",
    previewClass: "bg-gradient-to-r from-pink-500 via-purple-500 to-sky-400 bg-clip-text text-transparent",
  },
  purple: {
    label: "Mod Purple (Admin / Mod)",
    codes: "`5",
    previewClass: "text-purple-600",
  },
  default: {
    label: "Default White",
    codes: "`w",
    previewClass: "text-[#202020]",
  },
};

export function RolesTab() {
  const [roles, setRoles] = useState<RoleDef[]>([]);
  const [staff, setStaff] = useState<StaffMember[]>([]);
  const [roleForm, setRoleForm] = useState({
    role_id: 2,
    name: "Admin",
    prefix: "@",
    style_preset: "purple",
    color_codes: "`5",
    permissions: {
      long_punch: true,
      mod_zoom: true,
      break_bedrock: false,
      admin_panel: false,
      citem: false,
      mod_commands: true,
      owner_utility: false,
    },
  });
  const [assignGrowid, setAssignGrowid] = useState("");
  const [assignRoleId, setAssignRoleId] = useState(2);
  const [msg, setMsg] = useState<string | null>(null);

  async function loadRoles() {
    const res = await fetch("/api/roles");
    if (res.ok) {
      const data = await res.json();
      setRoles(data.roles || []);
      setStaff(data.staff || []);
    }
  }

  useEffect(() => {
    loadRoles();
  }, []);

  function selectRoleToEdit(r: RoleDef) {
    let perms = roleForm.permissions;
    try {
      perms = { ...perms, ...JSON.parse(r.permissions_json) };
    } catch {
      // keep defaults
    }
    setRoleForm({
      role_id: r.role_id,
      name: r.name,
      prefix: r.prefix,
      style_preset: r.style_preset,
      color_codes: r.color_codes,
      permissions: perms,
    });
  }

  async function saveRole(e: React.FormEvent) {
    e.preventDefault();
    setMsg(null);
    const res = await fetch("/api/roles", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ mode: "role", ...roleForm }),
    });
    const data = await res.json();
    if (res.ok) {
      setMsg(`Saved role "${roleForm.name}".`);
      loadRoles();
    } else {
      setMsg(data.message || "Failed to save role.");
    }
  }

  async function assignRole(e: React.FormEvent) {
    e.preventDefault();
    setMsg(null);
    const res = await fetch("/api/roles", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ mode: "assign", growid: assignGrowid, role_id: Number(assignRoleId) }),
    });
    const data = await res.json();
    if (res.ok) {
      setMsg(`Assigned role #${assignRoleId} to ${assignGrowid}.`);
      setAssignGrowid("");
      loadRoles();
    } else {
      setMsg(data.message || "Failed to assign role.");
    }
  }

  const presetInfo = PRESETS[roleForm.style_preset] || PRESETS.default;

  return (
    <div className="space-y-10">
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
        {/* Role Editor */}
        <form
          onSubmit={saveRole}
          className="space-y-4 rounded-lg border border-[#e5e7eb] bg-white p-6 lg:col-span-7"
        >
          <div className="flex items-center justify-between">
            <h3 className="font-display text-[20px] font-normal text-[#202020]">Role & Style Designer</h3>
            <span className={`font-display text-[18px] font-semibold ${presetInfo.previewClass}`}>
              {roleForm.prefix}GrowID
            </span>
          </div>

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div>
              <label className="mb-1 block text-[12px] text-[#525252]">Role ID (0-20)</label>
              <input
                type="number"
                min={0}
                max={20}
                value={roleForm.role_id}
                onChange={(e) => setRoleForm({ ...roleForm, role_id: Number(e.target.value) })}
                className="w-full rounded border border-[#e5e7eb] px-3 py-2 text-[14px]"
              />
            </div>
            <div>
              <label className="mb-1 block text-[12px] text-[#525252]">Role Name</label>
              <input
                type="text"
                value={roleForm.name}
                onChange={(e) => setRoleForm({ ...roleForm, name: e.target.value })}
                className="w-full rounded border border-[#e5e7eb] px-3 py-2 text-[14px]"
              />
            </div>
            <div>
              <label className="mb-1 block text-[12px] text-[#525252]">Prefix (e.g. @)</label>
              <input
                type="text"
                maxLength={8}
                value={roleForm.prefix}
                onChange={(e) => setRoleForm({ ...roleForm, prefix: e.target.value })}
                className="w-full rounded border border-[#e5e7eb] px-3 py-2 text-[14px]"
              />
            </div>
            <div>
              <label className="mb-1 block text-[12px] text-[#525252]">Style Preset</label>
              <select
                value={roleForm.style_preset}
                onChange={(e) => {
                  const key = e.target.value;
                  setRoleForm({
                    ...roleForm,
                    style_preset: key,
                    color_codes: PRESETS[key]?.codes ?? roleForm.color_codes,
                  });
                }}
                className="w-full rounded border border-[#e5e7eb] bg-white px-3 py-2 text-[14px]"
              >
                {Object.entries(PRESETS).map(([k, v]) => (
                  <option key={k} value={k}>
                    {v.label}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div>
            <label className="mb-1 block text-[12px] text-[#525252]">Growtopia Color Codes (comma-separated)</label>
            <input
              type="text"
              value={roleForm.color_codes}
              onChange={(e) => setRoleForm({ ...roleForm, color_codes: e.target.value })}
              className="w-full rounded border border-[#e5e7eb] px-3 py-2 font-mono text-[13px]"
            />
          </div>

          <div className="grid grid-cols-2 gap-2 pt-2 sm:grid-cols-3">
            {Object.entries(roleForm.permissions).map(([permKey, val]) => (
              <label key={permKey} className="flex items-center gap-2 text-[13px]">
                <input
                  type="checkbox"
                  checked={val}
                  onChange={(e) =>
                    setRoleForm({
                      ...roleForm,
                      permissions: { ...roleForm.permissions, [permKey]: e.target.checked },
                    })
                  }
                  className="accent-[#ff682c]"
                />
                {permKey.replace(/_/g, " ")}
              </label>
            ))}
          </div>

          <div className="flex items-center gap-4 pt-2">
            <button
              type="submit"
              className="inline-flex h-10 items-center gap-2 rounded bg-[#202020] px-4 text-[14px] text-white hover:bg-[#333333]"
            >
              <Shield className="h-4 w-4" /> Save Role
            </button>
            {msg && <span className="text-[13px] text-[#ff682c]">{msg}</span>}
          </div>
        </form>

        {/* Assign Role + Existing Roles */}
        <div className="space-y-6 lg:col-span-5">
          <form onSubmit={assignRole} className="space-y-3 rounded-lg border border-[#e5e7eb] bg-white p-6">
            <h4 className="font-display text-[16px] font-normal text-[#202020]">Assign Role to Player</h4>
            <input
              type="text"
              value={assignGrowid}
              onChange={(e) => setAssignGrowid(e.target.value)}
              placeholder="Target GrowID (e.g. kindew)"
              className="w-full rounded border border-[#e5e7eb] px-3 py-2 text-[14px]"
              required
            />
            <select
              value={assignRoleId}
              onChange={(e) => setAssignRoleId(Number(e.target.value))}
              className="w-full rounded border border-[#e5e7eb] bg-white px-3 py-2 text-[14px]"
            >
              {roles.map((r) => (
                <option key={r.role_id} value={r.role_id}>
                  #{r.role_id} - {r.name}
                </option>
              ))}
            </select>
            <button
              type="submit"
              className="inline-flex h-10 items-center gap-2 rounded bg-[#202020] px-4 text-[14px] text-white hover:bg-[#333333]"
            >
              <UserCheck className="h-4 w-4" /> Assign Role
            </button>
          </form>

          <div className="rounded-lg border border-[#e5e7eb] bg-white p-6">
            <h4 className="font-display text-[16px] font-normal text-[#202020]">Defined Roles</h4>
            <div className="mt-3 space-y-2">
              {roles.map((r) => (
                <button
                  key={r.role_id}
                  type="button"
                  onClick={() => selectRoleToEdit(r)}
                  className="flex w-full items-center justify-between rounded border border-[#e5e7eb] px-3 py-2 text-left text-[13px] hover:border-[#ff682c]"
                >
                  <span>
                    <strong className="mr-2">#{r.role_id}</strong>
                    {r.prefix}
                    {r.name}
                  </span>
                  <span className="text-[#6b7280]">{r.style_preset}</span>
                </button>
              ))}
            </div>
          </div>
        </div>
      </div>

      {/* Staff Roster */}
      <section className="rounded-lg border border-[#e5e7eb] bg-white p-6">
        <h3 className="font-display text-[18px] font-normal text-[#202020]">Assigned Staff Roster</h3>
        <div className="mt-4 overflow-x-auto">
          <table className="w-full text-left text-[13px]">
            <thead className="border-b border-[#e5e7eb] text-[#6b7280]">
              <tr>
                <th className="py-2 pr-4 font-normal">UID</th>
                <th className="py-2 pr-4 font-normal">GrowID</th>
                <th className="py-2 pr-4 font-normal">Role ID</th>
                <th className="py-2 font-normal">Progression</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#e5e7eb]">
              {staff.map((s) => (
                <tr key={s.uid}>
                  <td className="py-2.5 pr-4 font-mono">{s.uid}</td>
                  <td className="py-2.5 pr-4 font-medium">{s.growid}</td>
                  <td className="py-2.5 pr-4">Role #{s.staff_role}</td>
                  <td className="py-2.5">
                    R{s.rebirth_count} · Lv {s.level}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>
    </div>
  );
}
