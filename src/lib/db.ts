import mysql from "mysql2/promise";

declare global {
  var __gurotopiaPool: mysql.Pool | undefined;
}

export function getPool(): mysql.Pool {
  if (!globalThis.__gurotopiaPool) {
    globalThis.__gurotopiaPool = mysql.createPool({
      host: process.env.MYSQL_HOST || "127.0.0.1",
      port: Number(process.env.MYSQL_PORT || 3306),
      user: process.env.MYSQL_USER || "root",
      password: process.env.MYSQL_PASSWORD || "",
      database: process.env.MYSQL_DATABASE || "gurotopia",
      waitForConnections: true,
      connectionLimit: 10,
      queueLimit: 0,
    });
  }
  return globalThis.__gurotopiaPool;
}
