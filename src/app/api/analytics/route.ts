import { NextRequest, NextResponse } from "next/server";
import { getPool } from "@/lib/db";
import { checkRateLimit, jsonError } from "@/lib/security";

export async function GET(req: NextRequest) {
  const limited = checkRateLimit(req, "analytics_read", 90, 60_000);
  if (limited) return limited;

  try {
    const pool = getPool();

    const [[summary]] = await pool.query<any[]>(`
      SELECT
        (SELECT COUNT(*) FROM peer) AS totalPlayers,
        (SELECT COALESCE(SUM(gems), 0) FROM peer) AS totalGems,
        (SELECT COALESCE(SUM(rebirth_count), 0) FROM player_progression) AS totalRebirths,
        (SELECT COALESCE(SUM(total_wls_sacrificed), 0) FROM player_progression) AS totalWlsBurned,
        (SELECT COALESCE(SUM(godly_drops_found), 0) FROM player_progression) AS totalGodlyDrops,
        (SELECT COUNT(*) FROM custom_item_defs) AS totalCustomItems
    `);

    const [topRebirths] = await pool.query<any[]>(`
      SELECT p.growid, pp.rebirth_count, pp.level, pp.staff_role
      FROM player_progression pp
      JOIN peer p ON p.uid = pp.player_id
      ORDER BY pp.rebirth_count DESC, pp.level DESC
      LIMIT 8
    `);

    const [topGodly] = await pool.query<any[]>(`
      SELECT p.growid, pp.godly_drops_found, pp.rebirth_count
      FROM player_progression pp
      JOIN peer p ON p.uid = pp.player_id
      ORDER BY pp.godly_drops_found DESC, pp.rebirth_count DESC
      LIMIT 8
    `);

    const [topBurners] = await pool.query<any[]>(`
      SELECT p.growid, pp.total_wls_sacrificed, pp.rebirth_count
      FROM player_progression pp
      JOIN peer p ON p.uid = pp.player_id
      ORDER BY pp.total_wls_sacrificed DESC
      LIMIT 8
    `);

    const [roleDist] = await pool.query<any[]>(`
      SELECT staff_role, COUNT(*) AS total
      FROM player_progression
      GROUP BY staff_role
      ORDER BY staff_role ASC
    `);

    const [auditLogs] = await pool.query<any[]>(`
      SELECT a.id, a.actor_id, COALESCE(p.growid, CONCAT('UID#', a.actor_id)) AS actor_name,
             a.action_type, a.details, a.created_at
      FROM rpg_audit_log a
      LEFT JOIN peer p ON p.uid = a.actor_id
      ORDER BY a.id DESC
      LIMIT 25
    `);

    const [activeEvents] = await pool.query<any[]>(`
      SELECT event_key, display_name, weather_id, xp_multiplier, luck_bonus
      FROM rpg_events_config
      WHERE is_active = 1
      LIMIT 1
    `);

    return NextResponse.json({
      summary,
      activeEvent: activeEvents[0] ?? null,
      leaderboards: { topRebirths, topGodly, topBurners },
      roleDistribution: roleDist,
      auditLogs,
    });
  } catch {
    return jsonError("DB_ERROR", "Failed to load analytics from MariaDB.", 500);
  }
}
