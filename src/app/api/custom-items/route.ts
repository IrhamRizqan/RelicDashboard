import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { getPool } from "@/lib/db";
import { checkRateLimit, jsonError } from "@/lib/security";

const CustomItemSchema = z
  .object({
    base_item_id: z.number().int().min(1).max(32767),
    custom_name: z.string().trim().min(1).max(64),
    rarity: z.number().int().min(0).max(5),
    drop_weight: z.number().int().min(1).max(1_000_000),
    min_rebirth: z.number().int().min(0).max(1000),
    luck_bonus: z.number().min(0).max(1000),
    xp_bonus: z.number().min(0).max(1000),
    break_power: z.number().int().min(0).max(1000),
    is_drop_enabled: z.boolean(),
  })
  .strict();

export async function GET(req: NextRequest) {
  const limited = checkRateLimit(req, "citems_read", 90, 60_000);
  if (limited) return limited;

  try {
    const pool = getPool();
    const [rows] = await pool.query<any[]>(
      `SELECT base_item_id, custom_name, rarity, drop_weight, min_rebirth,
              luck_bonus, xp_bonus, break_power, is_drop_enabled, updated_at
       FROM custom_item_defs
       ORDER BY rarity DESC, base_item_id ASC`
    );
    return NextResponse.json({ items: rows });
  } catch {
    return jsonError("DB_ERROR", "Failed to fetch custom items.", 500);
  }
}

export async function POST(req: NextRequest) {
  const limited = checkRateLimit(req, "citems_write", 30, 60_000);
  if (limited) return limited;

  let body: unknown;
  try {
    body = await req.json();
  } catch {
    return jsonError("INVALID_JSON", "Malformed JSON body.", 400);
  }

  const parsed = CustomItemSchema.safeParse(body);
  if (!parsed.success) {
    return jsonError("VALIDATION_ERROR", "Invalid custom item payload.", 400);
  }

  const d = parsed.data;
  try {
    const pool = getPool();
    await pool.execute(
      `INSERT INTO custom_item_defs
       (base_item_id, custom_name, rarity, drop_weight, min_rebirth, luck_bonus, xp_bonus, break_power, is_drop_enabled, updated_by)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, 0)
       ON DUPLICATE KEY UPDATE
         custom_name = VALUES(custom_name),
         rarity = VALUES(rarity),
         drop_weight = VALUES(drop_weight),
         min_rebirth = VALUES(min_rebirth),
         luck_bonus = VALUES(luck_bonus),
         xp_bonus = VALUES(xp_bonus),
         break_power = VALUES(break_power),
         is_drop_enabled = VALUES(is_drop_enabled)`,
      [
        d.base_item_id,
        d.custom_name,
        d.rarity,
        d.drop_weight,
        d.min_rebirth,
        d.luck_bonus,
        d.xp_bonus,
        d.break_power,
        d.is_drop_enabled ? 1 : 0,
      ]
    );
    await pool.execute(
      `INSERT INTO rpg_audit_log (actor_id, action_type, details) VALUES (0, 'CITEM_UPSERT', ?)`,
      [`web id=${d.base_item_id} name=${d.custom_name} rarity=${d.rarity}`]
    );
    return NextResponse.json({ ok: true });
  } catch {
    return jsonError("DB_ERROR", "Failed to save custom item.", 500);
  }
}

export async function DELETE(req: NextRequest) {
  const limited = checkRateLimit(req, "citems_delete", 20, 60_000);
  if (limited) return limited;

  const idParam = Number(req.nextUrl.searchParams.get("id"));
  if (!Number.isInteger(idParam) || idParam < 1 || idParam > 32767) {
    return jsonError("VALIDATION_ERROR", "Invalid base_item_id.", 400);
  }

  try {
    const pool = getPool();
    await pool.execute(`DELETE FROM custom_item_defs WHERE base_item_id = ?`, [idParam]);
    await pool.execute(
      `INSERT INTO rpg_audit_log (actor_id, action_type, details) VALUES (0, 'CITEM_DELETE', ?)`,
      [`web id=${idParam}`]
    );
    return NextResponse.json({ ok: true });
  } catch {
    return jsonError("DB_ERROR", "Failed to delete custom item.", 500);
  }
}
