import { databaseConfigured, getDatabase } from "@/lib/infra/database";
import { getRedis, redisConfigured, redisKey } from "@/lib/infra/redis";
import { connection } from "next/server";

export async function GET() {
  await connection();
  const [database, redis] = await Promise.all([
    (async () => {
      if (!databaseConfigured()) return "unconfigured";
      try { await getDatabase().$queryRaw`SELECT 1`; return "up"; } catch { return "down"; }
    })(),
    (async () => {
      if (!redisConfigured()) return "unconfigured";
      try { await (await getRedis()).ping(); return "up"; } catch { return "down"; }
    })(),
  ]);
  let lastScoreboardSync: string | null = null;
  let worker = "unknown";
  if (redis === "up") {
    try {
      const heartbeat = Number(await (await getRedis()).get(redisKey("worker:heartbeat")));
      worker = heartbeat && Date.now() - heartbeat < 60_000 ? "up" : "stale";
    } catch { worker = "unknown"; }
  }
  if (database === "up") {
    try {
      const run = await getDatabase().jobRun.findFirst({ where: { name: "scoreboard", status: "completed" }, orderBy: { finishedAt: "desc" } });
      lastScoreboardSync = run?.finishedAt?.toISOString() ?? null;
    } catch { return Response.json({ status: "unready", database: "down", redis }, { status: 503 }); }
  }
  const ready = database === "up" && redis === "up";
  return Response.json({ status: ready ? "ready" : "unready", database, redis, worker, lastScoreboardSync }, {
    status: ready ? 200 : 503, headers: { "Cache-Control": "no-store" },
  });
}
