import { randomUUID } from "node:crypto";
import { getRedis, redisConfigured, redisKey } from "./redis.ts";
import { logEvent } from "./log.ts";

export type StoredFeed = { data: unknown; time: number };

export async function readSharedFeed(key: string): Promise<StoredFeed | null> {
  if (!redisConfigured()) return null;
  try {
    const raw = await (await getRedis()).get(redisKey(`feed:${key}`));
    if (!raw) return null;
    const entry = JSON.parse(raw) as StoredFeed;
    return Number.isFinite(entry.time) && "data" in entry ? entry : null;
  } catch { logEvent("warn", "feed.cache_read_failed"); return null; }
}

export async function writeSharedFeed(key: string, entry: StoredFeed, ttl: number) {
  if (!redisConfigured()) return;
  try { await (await getRedis()).set(redisKey(`feed:${key}`), JSON.stringify(entry), "PX", ttl); }
  catch { logEvent("warn", "feed.cache_write_failed"); }
}

export async function acquireFeedLock(key: string): Promise<"busy" | "unavailable" | string> {
  if (!redisConfigured()) return "unavailable";
  try {
    const token = randomUUID();
    const result = await (await getRedis()).set(redisKey(`lock:${key}`), token, "PX", 20_000, "NX");
    return result ? token : "busy";
  } catch { logEvent("warn", "feed.lock_failed"); return "unavailable"; }
}

export async function releaseFeedLock(key: string, token: string) {
  if (token === "unavailable" || token === "busy" || !redisConfigured()) return;
  try {
    await (await getRedis()).eval("if redis.call('GET',KEYS[1]) == ARGV[1] then return redis.call('DEL',KEYS[1]) else return 0 end", 1, redisKey(`lock:${key}`), token);
  } catch { logEvent("warn", "feed.lock_release_failed"); }
}

export async function distributedCount(key: string): Promise<number | null> {
  if (!redisConfigured()) return null;
  try {
    const redis = await getRedis();
    const results = await redis.multi().incr(redisKey(key)).expire(redisKey(key), 120).exec();
    const value = results?.[0];
    return value && !value[0] && typeof value[1] === "number" ? value[1] : null;
  } catch { logEvent("warn", "redis.counter_failed"); return null; }
}

export async function readSnapshot(key: string): Promise<StoredFeed | null> {
  if (!process.env.DATABASE_URL?.trim()) return null;
  try {
    const { getDatabase } = await import("./database.ts");
    const entry = await getDatabase().feedSnapshot.findUnique({ where: { key } });
    return entry ? { data: entry.data, time: entry.fetchedAt.getTime() } : null;
  } catch { logEvent("warn", "feed.snapshot_read_failed"); return null; }
}

export async function writeSnapshot(key: string, resource: string, entry: StoredFeed) {
  if (!process.env.DATABASE_URL?.trim()) return false;
  try {
    const { getDatabase } = await import("./database.ts");
    const data = JSON.parse(JSON.stringify(entry.data)) as import("../../generated/prisma/client.ts").Prisma.InputJsonValue;
    const fetchedAt = new Date(entry.time);
    await getDatabase().feedSnapshot.upsert({
      where: { key }, create: { key, resource, data, fetchedAt }, update: { data, fetchedAt },
    });
    return true;
  } catch { logEvent("warn", "feed.snapshot_write_failed", { resource }); return false; }
}
