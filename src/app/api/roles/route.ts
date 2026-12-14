import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { getPool } from "@/lib/db";
import { checkRateLimit, jsonError } from "@/lib/security";

const UpsertRoleSchema = z
  .object({
    mode: z.literal("role"),
    role_id: z.number().int().min(0).max(20),
    name: z.string().trim().min(1).max(32),
    prefix: z.string().max(8),
    style_preset: z.string().trim().min(1).max(32),
    color_codes: z.string().trim().min(1).max(64),
    permissions: z
      .object({
        long_punch: z.boolean(),
        mod_zoom: z.boolean(),
        break_bedrock: z.boolean(),
        admin_panel: z.boolean(),
        citem: z.boolean(),
        mod_commands: z.boolean(),
        owner_utility: z.boolean(),
      })
      .strict(),
  })
  .strict();

const AssignRoleSchema = z
  .object({
    mode: z.literal("assign"),
    growid: z.string().trim().min(1).max(32),
    role_id: z.number().int().min(0).max(20),
  })
  .strict();

const PostSchema = z.discriminatedUnion("mode", [UpsertRoleSchema, AssignRoleSchema]);

export async function GET(req: NextRequest) {
  const limited = checkRateLimit(req, "roles_read", 90, 60_000);
  if (limited) return limited;

  try {
    const pool = getPool();
    const [roles] = await pool.query<any[]>(
      `SELECT role_id, name, prefix, style_preset, color_codes, permissions_json, updated_at
       FROM rpg_roles
       ORDER BY role_id ASC`
    );
    const [staff] = await pool.query<any[]>(
      `SELECT p.uid, p.growid, pp.staff_role, pp.level, pp.rebirth_count
       FROM player_progression pp
       JOIN peer p ON p.uid = pp.player_id
       WHERE pp.staff_role > 0
       ORDER BY pp.staff_role DESC, p.growid ASC`
    );
    return NextResponse.json({ roles, staff });
  } catch {
    return jsonError("DB_ERROR", "Failed to load roles.", 500);
  }
}

export async function POST(req: NextRequest) {
  const limited = checkRateLimit(req, "roles_write", 25, 60_000);
  if (limited) return limited;

  let body: unknown;
  try {
    body = await req.json();
  } catch {
    return jsonError("INVALID_JSON", "Malformed JSON body.", 400);
  }

  const parsed = PostSchema.safeParse(body);
  if (!parsed.success) {
    return jsonError("VALIDATION_ERROR", "Invalid role payload.", 400);
  }

  try {
    const pool = getPool();
    if (parsed.data.mode === "role") {
      const r = parsed.data;
      await pool.execute(
        `INSERT INTO rpg_roles (role_id, name, prefix, style_preset, color_codes, permissions_json)
         VALUES (?, ?, ?, ?, ?, ?)
         ON DUPLICATE KEY UPDATE
           name = VALUES(name),
           prefix = VALUES(prefix),
           style_preset = VALUES(style_preset),
           color_codes = VALUES(color_codes),
           permissions_json = VALUES(permissions_json)`,
        [
          r.role_id,
          r.name,
          r.prefix,
          r.style_preset,
          r.color_codes,
          JSON.stringify(r.permissions),
        ]
      );
      await pool.execute(
        `INSERT INTO rpg_audit_log (actor_id, action_type, details) VALUES (0, 'ROLE_UPSERT', ?)`,
        [`web role_id=${r.role_id} name=${r.name} style=${r.style_preset}`]
      );
      return NextResponse.json({ ok: true });
    }

    const { growid, role_id } = parsed.data;
    const [users] = await pool.execute<any[]>(
      `SELECT uid FROM peer WHERE LOWER(growid) = LOWER(?) LIMIT 1`,
      [growid]
    );
    if (!users.length) {
      return jsonError("NOT_FOUND", "Player GrowID not found.", 404);
    }
    const uid = users[0].uid;
    await pool.execute(
      `INSERT INTO player_progression (player_id, staff_role)
       VALUES (?, ?)
       ON DUPLICATE KEY UPDATE staff_role = VALUES(staff_role)`,
      [uid, role_id]
    );
    await pool.execute(
      `INSERT INTO rpg_audit_log (actor_id, action_type, details) VALUES (0, 'ROLE_ASSIGN', ?)`,
      [`web target=${growid} role_id=${role_id}`]
    );
    return NextResponse.json({ ok: true });
  } catch {
    return jsonError("DB_ERROR", "Failed to save role changes.", 500);
  }
}
