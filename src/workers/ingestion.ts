import { config } from "dotenv";
import { Queue, Worker, type Job } from "bullmq";
import { getDatabase, databaseConfigured } from "../lib/infra/database.ts";
import { disconnectRedis, getRedis, redisConfigured, redisKey } from "../lib/infra/redis.ts";
import { writeSnapshot } from "../lib/infra/feed-store.ts";
import { logEvent } from "../lib/infra/log.ts";
import { feedStorageKey, getNbaResource } from "../lib/nba/service.ts";
import { easternDate, shiftDate } from "../lib/nba/types.ts";

config({ path: [".env.local", ".env"], quiet: true });

function connectionOptions() {
  const url = new URL(process.env.REDIS_URL!);
  if (url.protocol !== "redis:" && url.protocol !== "rediss:") throw new Error("Invalid Redis URL.");
  return {
    host: url.hostname, port: Number(url.port || 6379), db: Number(url.pathname.slice(1) || 0),
    username: url.username ? decodeURIComponent(url.username) : undefined,
    password: url.password ? decodeURIComponent(url.password) : undefined,
    ...(url.protocol === "rediss:" ? { tls: {} } : {}), maxRetriesPerRequest: null,
  };
}

async function processJob(job: Job) {
  const db = getDatabase();
  const run = await db.jobRun.create({ data: { name: job.name, status: "running" } });
  try {
    const today = easternDate();
    const fetchFresh = async (resource: string, params: Record<string, string> = {}) => {
      const query = new URLSearchParams(params);
      const result = await getNbaResource(resource, query);
      if (result.stale) throw new Error("Feed returned stale data.");
      const saved = await writeSnapshot(feedStorageKey(resource, query), resource, { data: result.data, time: Date.parse(result.updatedAt) });
      if (!saved) throw new Error("Snapshot persistence failed.");
    };
    switch (job.name) {
      case "scoreboard":
        await fetchFresh("scoreboard", { date: today });
        await fetchFresh("scoreboard", { date: shiftDate(today, 1) });
        break;
      case "standings": await fetchFresh("standings"); break;
      case "teams": await fetchFresh("teams"); break;
      case "maintenance": {
        const cutoff = new Date(Date.now() - 30 * 24 * 60 * 60_000);
        await db.feedSnapshot.deleteMany({ where: { fetchedAt: { lt: cutoff } } });
        await db.jobRun.deleteMany({ where: { startedAt: { lt: cutoff } } });
        break;
      }
      default: throw new Error("Unknown ingestion job.");
    }
    await db.jobRun.update({ where: { id: run.id }, data: { status: "completed", finishedAt: new Date() } });
    logEvent("info", "job.completed", { name: job.name, runId: run.id });
  } catch {
    await db.jobRun.update({ where: { id: run.id }, data: { status: "failed", finishedAt: new Date() } }).catch(() => {});
    logEvent("error", "job.failed", { name: job.name, runId: run.id });
    throw new Error("Ingestion job failed.");
  }
}

async function main() {
  if (!databaseConfigured() || !redisConfigured()) throw new Error("Database and Redis are required for ingestion.");
  const connection = connectionOptions();
  const queue = new Queue("courtside-ingestion", { connection, prefix: "courtside:jobs" });
  queue.on("error", () => logEvent("error", "queue.error"));
  const schedules = [
    ["scoreboard", 2 * 60_000], ["standings", 15 * 60_000], ["teams", 24 * 60 * 60_000], ["maintenance", 24 * 60 * 60_000],
  ] as const;
  for (const [name, every] of schedules) {
    await queue.upsertJobScheduler(name, { every }, {
      name, data: {}, opts: { attempts: 3, backoff: { type: "exponential", delay: 15_000 }, removeOnComplete: 100, removeOnFail: 100 },
    });
  }
  const worker = new Worker("courtside-ingestion", processJob, { connection, prefix: "courtside:jobs", concurrency: 1 });
  worker.on("error", () => logEvent("error", "worker.error"));
  worker.on("failed", (job) => logEvent("warn", "worker.job_failed", { name: job?.name ?? "unknown" }));
  logEvent("info", "worker.started");
  const heartbeat = async () => {
    try { await (await getRedis()).set(redisKey("worker:heartbeat"), String(Date.now()), "EX", 60); }
    catch { logEvent("warn", "worker.heartbeat_failed"); }
  };
  await heartbeat();
  const heartbeatTimer = setInterval(() => { void heartbeat(); }, 15_000);
  heartbeatTimer.unref();
  let closing = false;
  const close = async () => {
    if (closing) return;
    closing = true;
    clearInterval(heartbeatTimer);
    await worker.close();
    await queue.close();
    await disconnectRedis();
    await getDatabase().$disconnect();
    logEvent("info", "worker.stopped");
  };
  process.on("SIGINT", () => { void close(); });
  process.on("SIGTERM", () => { void close(); });
}

void main().catch(() => {
  logEvent("error", "worker.start_failed");
  process.exitCode = 1;
});
