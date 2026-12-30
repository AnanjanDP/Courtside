import { distributedCount } from "./feed-store.ts";
import { getRedis, redisConfigured, redisKey } from "./redis.ts";
import { logEvent } from "./log.ts";

const localWindows = new Map<number, number>();
const localMetrics = new Map<string, number>();

export function windowLimit(now: number, limit: number, count: number) {
  return { allowed: count <= limit, retryAfter: Math.max(1, Math.ceil((60_000 - now % 60_000) / 1000)) };
}

async function apiAllowance() {
  const now = Date.now(), bucket = Math.floor(now / 60_000);
  const configured = Number(process.env.API_REQUESTS_PER_MINUTE ?? 600);
  const limit = Number.isSafeInteger(configured) && configured > 0 ? configured : 600;
  const shared = await distributedCount(`api:requests:${bucket}`);
  if (shared !== null) return windowLimit(now, limit, shared);
  for (const key of localWindows.keys()) if (key !== bucket) localWindows.delete(key);
  const count = (localWindows.get(bucket) ?? 0) + 1;
  localWindows.set(bucket, count);
  return windowLimit(now, limit, count);
}

async function recordRequest(route: string, status: number, duration: number) {
  const prefix = `${route}:${status}`;
  const counters: [string, number][] = [[`requests:${prefix}`, 1], [`duration_ms:${route}`, duration]];
  if (redisConfigured()) {
    try {
      const redis = await getRedis();
      const pipeline = redis.multi();
      for (const [key, value] of counters) pipeline.hincrby(redisKey("metrics"), key, value);
      await pipeline.exec();
      return;
    } catch { logEvent("warn", "metrics.write_failed"); }
  }
  for (const [key, value] of counters) localMetrics.set(key, (localMetrics.get(key) ?? 0) + value);
}

export function withOperations(route: string, handler: (request: Request) => Promise<Response>) {
  return async (request: Request) => {
    const started = Date.now();
    let response: Response;
    try {
      const allowance = await apiAllowance();
      response = allowance.allowed ? await handler(request) : Response.json({ error: "Request capacity reached. Please retry later." }, {
        status: 429, headers: { "Retry-After": String(allowance.retryAfter), "Cache-Control": "no-store" },
      });
    } catch {
      response = Response.json({ error: "The service is temporarily unavailable." }, { status: 503 });
    }
    const duration = Date.now() - started;
    await recordRequest(route, response.status, duration);
    logEvent(response.status >= 500 ? "error" : "info", "api.request", { route, status: response.status, durationMs: duration });
    return response;
  };
}

export async function metricsText() {
  const counters = Object.fromEntries(localMetrics) as Record<string, number>;
  if (redisConfigured()) {
    try {
      const shared = await (await getRedis()).hgetall(redisKey("metrics"));
      for (const [key, value] of Object.entries(shared)) counters[key] = (counters[key] ?? 0) + Number(value);
    } catch { logEvent("warn", "metrics.read_failed"); }
  }
  const lines = ["# TYPE courtside_api_requests_total counter", "# TYPE courtside_api_duration_ms_total counter"];
  for (const [key, value] of Object.entries(counters)) {
    const [kind, route, status] = key.split(":");
    if (kind === "requests") lines.push(`courtside_api_requests_total{route="${route}",status="${status}"} ${value}`);
    if (kind === "duration_ms") lines.push(`courtside_api_duration_ms_total{route="${route}"} ${value}`);
  }
  return lines.join("\n") + "\n";
}
