import http from "node:http";
import { spawn } from "node:child_process";
import crypto from "node:crypto";
import path from "node:path";
import os from "node:os";

const PORT = Number(process.env.BRIDGE_PORT || 4000);
const SECRET = process.env.BRIDGE_SECRET || "gurotopia-local-bridge-secret-change-me";
const GUROTOPIA_ROOT = path.resolve(process.cwd(), "..");
const SERVER_EXE = path.join(GUROTOPIA_ROOT, "build", "RelicGT.exe");

let serverProc = null;
let startedAt = null;
const logBuffer = [];
const MAX_LOGS = 200;

function pushLog(line) {
  const ts = new Date().toISOString();
  logBuffer.push(`[${ts}] ${line}`);
  if (logBuffer.length > MAX_LOGS) logBuffer.shift();
}

function timingSafeMatch(provided, expected) {
  if (!provided || !expected) return false;
  const a = Buffer.from(provided);
  const b = Buffer.from(expected);
  if (a.length !== b.length) return false;
  return crypto.timingSafeEqual(a, b);
}

function startServer() {
  if (serverProc) return { ok: true, alreadyRunning: true };

  const env = {
    ...process.env,
    PATH: `C:\\msys64\\mingw64\\bin;${GUROTOPIA_ROOT};${process.env.PATH || ""}`,
  };

  serverProc = spawn(SERVER_EXE, [], {
    cwd: GUROTOPIA_ROOT,
    env,
    stdio: ["ignore", "pipe", "pipe"],
  });
  startedAt = Date.now();
  pushLog(`Started RelicGT.exe (PID ${serverProc.pid})`);

  serverProc.stdout.on("data", (chunk) => {
    for (const line of chunk.toString("utf8").split(/\r?\n/)) {
      if (line.trim()) pushLog(line);
    }
  });
  serverProc.stderr.on("data", (chunk) => {
    for (const line of chunk.toString("utf8").split(/\r?\n/)) {
      if (line.trim()) pushLog(`[ERR] ${line}`);
    }
  });
  serverProc.on("exit", (code) => {
    pushLog(`RelicGT.exe exited with code ${code}`);
    serverProc = null;
    startedAt = null;
  });

  return { ok: true, pid: serverProc.pid };
}

function stopServer() {
  if (!serverProc) return { ok: true, alreadyStopped: true };
  serverProc.kill("SIGTERM");
  pushLog("Sent SIGTERM to RelicGT.exe");
  return { ok: true };
}

const server = http.createServer((req, res) => {
  res.setHeader("Content-Type", "application/json");
  const auth = req.headers["x-bridge-secret"];
  if (!timingSafeMatch(Array.isArray(auth) ? auth[0] : auth, SECRET)) {
    res.writeHead(401);
    res.end(JSON.stringify({ error: "UNAUTHORIZED" }));
    return;
  }

  if (req.method === "GET" && req.url === "/status") {
    const totalMem = os.totalmem();
    const freeMem = os.freemem();
    res.writeHead(200);
    res.end(
      JSON.stringify({
        running: Boolean(serverProc),
        pid: serverProc?.pid ?? null,
        uptimeSec: startedAt ? Math.floor((Date.now() - startedAt) / 1000) : 0,
        host: {
          platform: os.platform(),
          cpus: os.cpus().length,
          memUsedPct: Math.round(((totalMem - freeMem) / totalMem) * 100),
          loadAvg: os.loadavg()[0] ?? 0,
        },
        logs: logBuffer.slice(-80),
      })
    );
    return;
  }

  if (req.method === "POST" && req.url === "/start") {
    res.writeHead(200);
    res.end(JSON.stringify(startServer()));
    return;
  }

  if (req.method === "POST" && req.url === "/stop") {
    res.writeHead(200);
    res.end(JSON.stringify(stopServer()));
    return;
  }

  if (req.method === "POST" && req.url === "/restart") {
    stopServer();
    setTimeout(() => startServer(), 800);
    res.writeHead(200);
    res.end(JSON.stringify({ ok: true, restarting: true }));
    return;
  }

  res.writeHead(404);
  res.end(JSON.stringify({ error: "NOT_FOUND" }));
});

server.listen(PORT, "127.0.0.1", () => {
  console.log(`[RelicGT Bridge] Listening on http://127.0.0.1:${PORT}`);
});
