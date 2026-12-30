import test from "node:test";
import assert from "node:assert/strict";
import { randomInt, randomUUID } from "node:crypto";
import { config } from "dotenv";
import { getDatabase } from "../src/lib/infra/database.ts";
import { getRedis, redisKey, disconnectRedis } from "../src/lib/infra/redis.ts";
import { distributedCount, readSnapshot, readSharedFeed } from "../src/lib/infra/feed-store.ts";
import { feedStorageKey, getNbaResource } from "../src/lib/nba/service.ts";

config({ path: [".env.local", ".env"], quiet: true });

test("PostgreSQL snapshots and Redis cache work together", async (context) => {
  assert.ok(process.env.DATABASE_URL && process.env.REDIS_URL, "Configure local integration services first.");
  const db = getDatabase(), redis = await getRedis();
  const date = new Date(Date.UTC(9000, 0, 1) + randomInt(0, 300_000) * 86_400_000).toISOString().slice(0, 10);
  const params = new URLSearchParams({ date });
  const key = feedStorageKey("scoreboard", params);
  const counter = `test:counter:${randomUUID()}`;
  try {
    assert.equal(await redis.ping(), "PONG");
    let calls = 0;
    context.mock.method(globalThis, "fetch", async () => {
      calls++;
      return Response.json({ events: [] });
    });
    const [first, second] = await Promise.all([getNbaResource("scoreboard", params), getNbaResource("scoreboard", params)]);
    assert.equal(calls, 1);
    assert.deepEqual(first.data, []);
    assert.equal(first.updatedAt, second.updatedAt);
    assert.deepEqual((await readSnapshot(key))?.data, []);
    assert.deepEqual((await readSharedFeed(key))?.data, []);
    assert.equal(await distributedCount(counter), 1);
    assert.equal(await distributedCount(counter), 2);
  } finally {
    await db.feedSnapshot.deleteMany({ where: { key } });
    await redis.del(redisKey(`feed:${key}`), redisKey(`lock:${key}`), redisKey(counter));
    await db.$disconnect();
    await disconnectRedis();
  }
});
