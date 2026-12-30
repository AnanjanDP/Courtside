import test from "node:test";
import assert from "node:assert/strict";
import { windowLimit } from "../src/lib/infra/operations.ts";

test("request windows enforce their limit and return the next reset delay", () => {
  assert.deepEqual(windowLimit(61_000, 10, 10), { allowed: true, retryAfter: 59 });
  assert.deepEqual(windowLimit(119_999, 10, 11), { allowed: false, retryAfter: 1 });
});
