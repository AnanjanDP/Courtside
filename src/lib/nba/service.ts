import {
  mapGameDetail, mapGameLog, mapInjuries, mapNews, mapPlayerProfile, mapPlayerSearch, mapPlayerStats, mapRoster, mapScoreboard, mapStandings, mapTeams, mapTeamSchedule, mapTeamStats,
} from "./espn-adapter.ts";
import { isIsoDate, type ApiEnvelope } from "./types.ts";
import {
  acquireFeedLock, distributedCount, readSharedFeed, readSnapshot, releaseFeedLock,
  writeSharedFeed, writeSnapshot, type StoredFeed,
} from "../infra/feed-store.ts";

const SITE = "https://site.api.espn.com/apis/site/v2/sports/basketball/nba";
const WEB = "https://site.web.api.espn.com/apis/common/v3/sports/basketball/nba";
const CORE = "https://sports.core.api.espn.com/v2/sports/basketball/leagues/nba";
const STANDINGS = "https://site.api.espn.com/apis/v2/sports/basketball/nba/standings";

type RequestSpec = { url: string; ttl: number; maxStale: number; map: (value: unknown) => unknown };
type CacheEntry = { data: unknown; time: number };
const cache = new Map<string, CacheEntry>();
const pending = new Map<string, Promise<ApiEnvelope<unknown>>>();
let requestTimes: number[] = [];
let blockedUntil = 0;

export class NbaServiceError extends Error {
  status: number;
  retryAfter?: number;

  constructor(message: string, status = 503, retryAfter?: number) {
    super(message);
    this.status = status;
    this.retryAfter = retryAfter;
  }
}

function numericId(params: URLSearchParams, name: string, max: number) {
  const value = params.get(name) ?? "";
  if (!new RegExp(`^\\d{1,${max}}$`).test(value)) throw new NbaServiceError(`A valid ${name} is required.`, 400);
  return value;
}

function requestSpec(resource: string, params: URLSearchParams): RequestSpec {
  const minute = 60_000;
  switch (resource) {
    case "scoreboard": {
      const date = params.get("date") ?? "";
      if (!isIsoDate(date)) throw new NbaServiceError("A valid date is required.", 400);
      return { url: `${SITE}/scoreboard?dates=${date.replaceAll("-", "")}`, ttl: 30_000, maxStale: 15 * minute, map: mapScoreboard };
    }
    case "standings":
      return { url: STANDINGS, ttl: 5 * minute, maxStale: 24 * 60 * minute, map: mapStandings };
    case "teams":
      return { url: `${SITE}/teams`, ttl: 60 * minute, maxStale: 24 * 60 * minute, map: mapTeams };
    case "team-schedule":
      return { url: `${SITE}/teams/${numericId(params, "team", 3)}/schedule`, ttl: 2 * minute, maxStale: 60 * minute, map: mapTeamSchedule };
    case "news":
      return { url: `${SITE}/news?limit=50`, ttl: 5 * minute, maxStale: 60 * minute, map: mapNews };
    case "injuries":
      return { url: `${SITE}/injuries`, ttl: 5 * minute, maxStale: 30 * minute, map: mapInjuries };
    case "team-stats":
      return { url: `${SITE}/teams/${numericId(params, "team", 3)}/statistics`, ttl: 15 * minute, maxStale: 24 * 60 * minute, map: mapTeamStats };
    case "roster":
      return { url: `${SITE}/teams/${numericId(params, "team", 3)}/roster`, ttl: 15 * minute, maxStale: 24 * 60 * minute, map: mapRoster };
    case "player-stats":
      return { url: `${WEB}/athletes/${numericId(params, "player", 10)}/overview`, ttl: 15 * minute, maxStale: 24 * 60 * minute, map: mapPlayerStats };
    case "player-search": {
      const query = (params.get("query") ?? "").trim();
      if (query.length < 2 || query.length > 80 || !/^[\p{L}\p{M} .'-]+$/u.test(query)) throw new NbaServiceError("A valid player name is required.", 400);
      const search = new URLSearchParams({ query, type: "player", sport: "basketball", league: "nba", limit: "10" });
      return { url: `https://site.api.espn.com/apis/common/v3/search?${search}`, ttl: 60 * minute, maxStale: 24 * 60 * minute, map: mapPlayerSearch };
    }
    case "player-profile":
      return { url: `${CORE}/athletes/${numericId(params, "player", 10)}`, ttl: 60 * minute, maxStale: 24 * 60 * minute, map: mapPlayerProfile };
    case "player-log": {
      const player = numericId(params, "player", 10);
      const season = params.get("season");
      if (season && (!/^\d{4}$/.test(season) || Number(season) < 2000 || Number(season) > new Date().getUTCFullYear() + 1)) {
        throw new NbaServiceError("A valid season year is required.", 400);
      }
      return { url: `${WEB}/athletes/${player}/gamelog${season ? `?season=${season}` : ""}`, ttl: 5 * minute, maxStale: 24 * 60 * minute, map: mapGameLog };
    }
    case "game":
      return { url: `${SITE}/summary?event=${numericId(params, "id", 12)}`, ttl: 30_000, maxStale: 15 * minute, map: mapGameDetail };
    default:
      throw new NbaServiceError("Unknown NBA resource.", 400);
  }
}

function envelope(entry: CacheEntry, stale: boolean): ApiEnvelope<unknown> {
  return { data: entry.data, updatedAt: new Date(entry.time).toISOString(), stale };
}

export function feedStorageKey(resource: string, params: URLSearchParams) {
  return `${resource}:${requestSpec(resource, params).url}`;
}

function retrySeconds(header: string | null) {
  if (!header) return 60;
  const seconds = Number(header);
  const delay = Number.isFinite(seconds) ? seconds : (Date.parse(header) - Date.now()) / 1000;
  return Number.isFinite(delay) ? Math.max(1, Math.min(300, Math.ceil(delay))) : 60;
}

export async function getNbaResource(resource: string, params: URLSearchParams): Promise<ApiEnvelope<unknown>> {
  const spec = requestSpec(resource, params);
  const existing = cache.get(spec.url);
  const age = existing ? Date.now() - existing.time : Infinity;
  if (existing && age < spec.ttl) return envelope(existing, false);
  const inFlight = pending.get(spec.url);
  if (inFlight) return inFlight;

  const task = (async () => {
    const key = `${resource}:${spec.url}`;
    let fallback: StoredFeed | null = existing ?? null;
    let lock = "unavailable";
    try {
      const shared = await readSharedFeed(key);
      if (shared && (!fallback || shared.time > fallback.time)) fallback = shared;
      if (fallback && Date.now() - fallback.time < spec.ttl) {
        cache.set(spec.url, fallback);
        return envelope(fallback, false);
      }
      lock = await acquireFeedLock(key);
      if (lock === "busy") {
        const deadline = Date.now() + 10_500;
        while (Date.now() < deadline) {
          await new Promise((resolve) => setTimeout(resolve, 150));
          const refreshed = await readSharedFeed(key);
          if (refreshed && Date.now() - refreshed.time < spec.ttl) {
            cache.set(spec.url, refreshed);
            return envelope(refreshed, false);
          }
        }
        throw new NbaServiceError("The NBA feed refresh is in progress.");
      }
      const now = Date.now();
      requestTimes = requestTimes.filter((time) => now - time < 60_000);
      if (blockedUntil > now || requestTimes.length >= 30) {
        const until = Math.max(blockedUntil, requestTimes.length >= 30 ? requestTimes[0] + 60_000 : 0);
        throw new NbaServiceError("The data feed is temporarily rate limited.", 429, Math.max(1, Math.ceil((until - now) / 1000)));
      }
      const sharedCount = await distributedCount(`upstream:espn:${Math.floor(now / 60_000)}`);
      if (sharedCount !== null && sharedCount > 30) {
        throw new NbaServiceError("The data feed is temporarily rate limited.", 429, Math.max(1, Math.ceil((60_000 - now % 60_000) / 1000)));
      }
      requestTimes.push(now);
      const response = await fetch(spec.url, { cache: "no-store", signal: AbortSignal.timeout(10_000) });
      if (response.status === 429) {
        const retryAfter = retrySeconds(response.headers.get("retry-after"));
        blockedUntil = Date.now() + retryAfter * 1000;
        throw new NbaServiceError("The data feed is temporarily rate limited.", 429, retryAfter);
      }
      if (!response.ok) throw new NbaServiceError("The NBA data feed is unavailable.");
      const data = spec.map(await response.json());
      const entry = { data, time: Date.now() };
      if (cache.size >= 256 && !cache.has(spec.url)) cache.delete(cache.keys().next().value!);
      cache.set(spec.url, entry);
      await writeSharedFeed(key, entry, spec.maxStale);
      await writeSnapshot(key, resource, entry);
      return envelope(entry, false);
    } catch (error) {
      if (!fallback) fallback = await readSnapshot(key);
      if (fallback && Date.now() - fallback.time < spec.maxStale) return envelope(fallback, true);
      if (error instanceof NbaServiceError) throw error;
      throw new NbaServiceError("The NBA data feed is unavailable. Please try again.");
    } finally {
      await releaseFeedLock(key, lock);
    }
  })();
  pending.set(spec.url, task);
  try {
    return await task;
  } finally {
    pending.delete(spec.url);
  }
}
