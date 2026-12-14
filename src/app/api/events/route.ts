import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { getPool } from "@/lib/db";
import { checkRateLimit, jsonError } from "@/lib/security";

const UpsertEventSchema = z
  .object({
    event_key: z
      .string()
      .trim()
      .min(2)
      .max(32)
      .regex(/^[a-z0-9_]+$/),
    display_name: z.string().trim().min(1).max(64),
    holiday_id: z.number().int().min(0).max(255),
    weather_id: z.number().int().min(0).max(255),
    theme_string: z.string().trim().max(64),
    greeting_text: z.string().trim().max(255),
    xp_multiplier: z.number().min(0.1).max(20),
    luck_bonus: z.number().min(0).max(50),
    drop_items_csv: z.string().trim().max(255),
    is_active: z.boolean(),
  })
  .strict();

export async function GET(req: NextRequest) {
  const limited = checkRateLimit(req, "events_read", 90, 60_000);
  if (limited) return limited;

  try {
    const pool = getPool();
    const [events] = await pool.query<any[]>(
      `SELECT event_key, display_name, holiday_id, weather_id, theme_string,
              greeting_text, xp_multiplier, luck_bonus, drop_items_csv, is_active, updated_at
       FROM rpg_events_config
       ORDER BY is_active DESC, display_name ASC`
    );
    return NextResponse.json({ events });
  } catch {
    return jsonError("DB_ERROR", "Failed to fetch events.", 500);
  }
}

export async function POST(req: NextRequest) {
  const limited = checkRateLimit(req, "events_write", 25, 60_000);
  if (limited) return limited;

  let body: unknown;
  try {
    body = await req.json();
  } catch {
    return jsonError("INVALID_JSON", "Malformed JSON body.", 400);
  }

  const parsed = UpsertEventSchema.safeParse(body);
  if (!parsed.success) {
    return jsonError("VALIDATION_ERROR", "Invalid event payload.", 400);
  }

  const e = parsed.data;
  try {
    const pool = getPool();
    if (e.is_active) {
      await pool.execute(`UPDATE rpg_events_config SET is_active = 0`);
    }
    await pool.execute(
      `INSERT INTO rpg_events_config
       (event_key, display_name, holiday_id, weather_id, theme_string, greeting_text, xp_multiplier, luck_bonus, drop_items_csv, is_active)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
       ON DUPLICATE KEY UPDATE
         display_name = VALUES(display_name),
         holiday_id = VALUES(holiday_id),
         weather_id = VALUES(weather_id),
         theme_string = VALUES(theme_string),
         greeting_text = VALUES(greeting_text),
         xp_multiplier = VALUES(xp_multiplier),
         luck_bonus = VALUES(luck_bonus),
         drop_items_csv = VALUES(drop_items_csv),
         is_active = VALUES(is_active)`,
      [
        e.event_key,
        e.display_name,
        e.holiday_id,
        e.weather_id,
        e.theme_string,
        e.greeting_text,
        e.xp_multiplier,
        e.luck_bonus,
        e.drop_items_csv,
        e.is_active ? 1 : 0,
      ]
    );
    await pool.execute(
      `INSERT INTO rpg_audit_log (actor_id, action_type, details) VALUES (0, 'EVENT_CHANGE', ?)`,
      [`web key=${e.event_key} active=${e.is_active ? 1 : 0} weather=${e.weather_id}`]
    );
    return NextResponse.json({ ok: true });
  } catch {
    return jsonError("DB_ERROR", "Failed to save event.", 500);
  }
}
