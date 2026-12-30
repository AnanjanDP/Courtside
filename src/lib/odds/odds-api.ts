import { mapOddsApiEvents, type MarketEvent } from "./markets.ts";
import type { ApiEnvelope } from "../nba/types.ts";
import { acquireFeedLock, readSharedFeed, releaseFeedLock, writeSharedFeed } from "../infra/feed-store.ts";

export type OddsApiBoard = { configured: boolean; events: MarketEvent[]; remaining: number | null; cost: number | null };
const TTL = 15 * 60_000;
const CACHE_KEY = "odds-api:us:moneyline-spread-total";
let cached: ApiEnvelope<OddsApiBoard> | undefined;
let pending: Promise<ApiEnvelope<OddsApiBoard>> | undefined;
let blockedUntil = 0;

export function oddsApiConfigured() {
  return Boolean(process.env.ODDS_API_KEY?.trim());
}

function headerNumber(value: string | null) {
  if (value === null || !value.trim()) return null;
  const parsed = Number(value);
  return Number.isFinite(parsed) && parsed >= 0 ? parsed : null;
}

export function oddsApiStatus(): ApiEnvelope<OddsApiBoard> {
  return { data: { configured: oddsApiConfigured(), events: [], remaining: null, cost: null }, updatedAt: new Date().toISOString(), stale: false };
}

export async function getOddsApiBoard(): Promise<ApiEnvelope<OddsApiBoard>> {
  const key = process.env.ODDS_API_KEY?.trim();
  if (!key) return oddsApiStatus();
  const age = cached ? Date.now() - Date.parse(cached.updatedAt) : Infinity;
  if (cached && age < TTL) return cached;
  if (pending) return pending;
  const task = (async () => {
    let lock = "unavailable";
    try {
      const shared = await readSharedFeed(CACHE_KEY);
      if (shared && (!cached || shared.time > Date.parse(cached.updatedAt))) {
        cached = { data: shared.data as OddsApiBoard, updatedAt: new Date(shared.time).toISOString(), stale: false };
      }
      if (cached && Date.now() - Date.parse(cached.updatedAt) < TTL) return cached;
      lock = await acquireFeedLock(CACHE_KEY);
      if (lock === "busy") {
        const deadline = Date.now() + 10_500;
        while (Date.now() < deadline) {
          await new Promise((resolve) => setTimeout(resolve, 150));
          const refreshed = await readSharedFeed(CACHE_KEY);
          if (refreshed && Date.now() - refreshed.time < TTL) {
            cached = { data: refreshed.data as OddsApiBoard, updatedAt: new Date(refreshed.time).toISOString(), stale: false };
            return cached;
          }
        }
        throw new Error("Odds refresh is in progress.");
      }
      if (Date.now() < blockedUntil) throw new Error("Odds feed is temporarily limited.");
      const response = await fetch("https://api.the-odds-api.com/v4/sports/basketball_nba/odds?regions=us&markets=h2h,spreads,totals&oddsFormat=decimal", {
        headers: { "x-api-key": key }, cache: "no-store", signal: AbortSignal.timeout(10_000),
      });
      if (response.status === 429) {
        blockedUntil = Date.now() + 60_000;
        throw new Error("Odds feed is temporarily limited.");
      }
      if (!response.ok) throw new Error("Odds provider could not return markets. Check the configured key and quota.");
      const events = mapOddsApiEvents(await response.json());
      cached = {
        data: { configured: true, events, remaining: headerNumber(response.headers.get("x-requests-remaining")), cost: headerNumber(response.headers.get("x-requests-last")) },
        updatedAt: new Date().toISOString(), stale: false,
      };
      await writeSharedFeed(CACHE_KEY, { data: cached.data, time: Date.parse(cached.updatedAt) }, 60 * 60_000);
      return cached;
    } catch {
      if (cached && Date.now() - Date.parse(cached.updatedAt) < 60 * 60_000) return { ...cached, stale: true };
      throw new Error("The odds provider is unavailable. Check the configured key, quota, or try again later.");
    } finally {
      await releaseFeedLock(CACHE_KEY, lock);
    }
  })();
  pending = task;
  try { return await task; } finally { pending = undefined; }
}
