import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { callBridge, checkRateLimit, jsonError } from "@/lib/security";

const ServerActionSchema = z
  .object({
    action: z.enum(["start", "stop", "restart"]),
  })
  .strict();

export async function GET(req: NextRequest) {
  const limited = checkRateLimit(req, "server_status", 120, 60_000);
  if (limited) return limited;

  try {
    const status = await callBridge("/status", "GET");
    return NextResponse.json({ connected: true, ...status });
  } catch {
    return NextResponse.json({
      connected: false,
      running: false,
      pid: null,
      uptimeSec: 0,
      host: null,
      logs: [],
      message: "Local Windows Bridge is offline. Start `npm run bridge` on your host.",
    });
  }
}

export async function POST(req: NextRequest) {
  const limited = checkRateLimit(req, "server_control", 15, 60_000);
  if (limited) return limited;

  let body: unknown;
  try {
    body = await req.json();
  } catch {
    return jsonError("INVALID_JSON", "Malformed JSON request body.", 400);
  }

  const parsed = ServerActionSchema.safeParse(body);
  if (!parsed.success) {
    return jsonError("VALIDATION_ERROR", "Invalid server control action.", 400);
  }

  try {
    const result = await callBridge(`/${parsed.data.action}`, "POST");
    return NextResponse.json(result);
  } catch {
    return jsonError("BRIDGE_UNAVAILABLE", "Could not reach RelicGT local bridge.", 502);
  }
}
