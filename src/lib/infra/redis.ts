import { Redis } from "ioredis";
import { logEvent } from "./log.ts";

const globalRedis = globalThis as unknown as { courtsideRedis?: Redis; courtsideRedisConnect?: Promise<Redis> };
export function redisConfigured() { return Boolean(process.env.REDIS_URL?.trim()); }

export async function getRedis(): Promise<Redis> {
  const url = process.env.REDIS_URL?.trim();
  if (!url) throw new Error("Redis is not configured.");
  if (globalRedis.courtsideRedis?.status === "ready") return globalRedis.courtsideRedis;
  if (globalRedis.courtsideRedisConnect) return globalRedis.courtsideRedisConnect;
  const client = new Redis(url, {
    lazyConnect: true, enableOfflineQueue: false, connectTimeout: 1500,
    commandTimeout: 2000, maxRetriesPerRequest: 1, retryStrategy: () => null,
  });
  client.on("error", () => logEvent("warn", "redis.connection_error"));
  globalRedis.courtsideRedis = client;
  const connecting = client.connect().then(() => client).catch((error: unknown) => {
    client.disconnect();
    throw error;
  }).finally(() => { globalRedis.courtsideRedisConnect = undefined; });
  globalRedis.courtsideRedisConnect = connecting;
  return connecting;
}

export function redisKey(key: string) { return `courtside:v1:${key}`; }

export async function disconnectRedis() {
  globalRedis.courtsideRedis?.disconnect();
  globalRedis.courtsideRedis = undefined;
}
