import { americanToDecimal, calculateMargin, impliedProbability, validateDecimalOdds } from "./calculations.ts";
import type { NbaGame } from "../nba/types.ts";

export type MarketKey = "h2h" | "spreads" | "totals";
export type MarketOutcome = { name: string; price: number; point: number | null };
export type Market = { key: MarketKey; outcomes: MarketOutcome[] };
export type MarketBook = { key: string; title: string; updatedAt: string | null; markets: Market[] };
export type MarketEvent = { id: string; homeTeam: string; awayTeam: string; commenceTime: string; books: MarketBook[] };

type Obj = Record<string, unknown>;
const obj = (value: unknown): Obj => value && typeof value === "object" && !Array.isArray(value) ? value as Obj : {};
const list = (value: unknown): unknown[] => Array.isArray(value) ? value : [];
const text = (value: unknown) => typeof value === "string" || typeof value === "number" ? String(value) : "";
const number = (value: unknown): number | null => {
  if ((typeof value !== "string" && typeof value !== "number") || !text(value).trim()) return null;
  const parsed = Number(value);
  return Number.isFinite(parsed) ? parsed : null;
};
const american = (value: unknown): number | null => {
  const parsed = number(value);
  if (parsed === null) return null;
  try { return americanToDecimal(parsed); } catch { return null; }
};
const decimal = (value: unknown): number | null => {
  const parsed = number(value);
  if (parsed === null) return null;
  try { return validateDecimalOdds(parsed); } catch { return null; }
};
const marketKey = (value: unknown): value is MarketKey => value === "h2h" || value === "spreads" || value === "totals";
const stamp = (value: unknown) => {
  const date = new Date(text(value));
  return Number.isFinite(date.getTime()) ? date.toISOString() : null;
};

export function mapEspnBooks(value: unknown, home: string, away: string): MarketBook[] {
  return list(value).flatMap((entry) => {
    const book = obj(entry), provider = obj(book.provider);
    const title = text(provider.name);
    if (!title) return [];
    const markets: Market[] = [];
    const add = (key: MarketKey, outcomes: (MarketOutcome | null)[]) => {
      if (outcomes.length === 2 && outcomes.every((outcome): outcome is MarketOutcome => outcome !== null)) markets.push({ key, outcomes });
    };
    const outcome = (name: string, price: number | null, point: number | null = null): MarketOutcome | null =>
      price === null ? null : { name, price, point };
    const close = (market: string, side: string) => obj(obj(obj(book[market])[side]).close);
    const homeOdds = obj(book.homeTeamOdds), awayOdds = obj(book.awayTeamOdds);
    add("h2h", [outcome(home, american(close("moneyline", "home").odds ?? homeOdds.moneyLine)),
      outcome(away, american(close("moneyline", "away").odds ?? awayOdds.moneyLine))]);
    const homeSpread = close("pointSpread", "home"), awaySpread = close("pointSpread", "away");
    const hp = number(homeSpread.line), ap = number(awaySpread.line);
    if (hp !== null && ap !== null && Math.abs(hp + ap) < 0.001) {
      add("spreads", [outcome(home, american(homeSpread.odds ?? homeOdds.spreadOdds), hp),
        outcome(away, american(awaySpread.odds ?? awayOdds.spreadOdds), ap)]);
    }
    const over = close("total", "over"), under = close("total", "under");
    const total = number(book.overUnder);
    if (total !== null && total > 0) {
      add("totals", [outcome("Over", american(over.odds ?? book.overOdds), total),
        outcome("Under", american(under.odds ?? book.underOdds), total)]);
    }
    return markets.length ? [{ key: text(provider.id) || title, title, updatedAt: null, markets }] : [];
  });
}

export function mapOddsApiEvents(value: unknown): MarketEvent[] {
  if (!Array.isArray(value)) throw new Error("Unexpected odds response.");
  return value.flatMap((entry) => {
    const event = obj(entry), id = text(event.id), homeTeam = text(event.home_team), awayTeam = text(event.away_team);
    const commenceTime = stamp(event.commence_time);
    if (!id || !homeTeam || !awayTeam || !commenceTime) return [];
    const books = list(event.bookmakers).flatMap((item): MarketBook[] => {
      const book = obj(item), key = text(book.key), title = text(book.title);
      const markets = list(book.markets).flatMap((item): Market[] => {
        const market = obj(item);
        if (!marketKey(market.key)) return [];
        const outcomes = list(market.outcomes).flatMap((item): MarketOutcome[] => {
          const outcome = obj(item), name = text(outcome.name), price = decimal(outcome.price), point = number(outcome.point);
          if (!name || price === null || (market.key !== "h2h" && point === null)) return [];
          return [{ name, price, point }];
        });
        if (outcomes.length !== 2) return [];
        return [{ key: market.key, outcomes }];
      });
      return key && title && markets.length ? [{ key, title, updatedAt: stamp(book.last_update), markets }] : [];
    });
    return [{ id, homeTeam, awayTeam, commenceTime, books }];
  });
}

const normalize = (name: string) => name.toLowerCase().replace(/[^a-z0-9]/g, "");
export function matchOddsEvent(game: NbaGame, events: MarketEvent[]): MarketEvent | null {
  const matchesTeam = (name: string, team: NbaGame["home"]) => {
    const full = normalize(name), nickname = normalize(team.name);
    return full === normalize(`${team.city} ${team.name}`) || Boolean(nickname && full.endsWith(nickname));
  };
  const matches = events.filter((event) => matchesTeam(event.homeTeam, game.home) && matchesTeam(event.awayTeam, game.away)
    && Math.abs(new Date(event.commenceTime).getTime() - new Date(game.startTime).getTime()) <= 6 * 60 * 60 * 1000);
  return matches.length === 1 ? matches[0] : null;
}

export function analyzeMarket(market: Market) {
  if (market.outcomes.length !== 2) return null;
  const [a, b] = market.outcomes;
  if (market.key === "spreads" && (a.point === null || b.point === null || Math.abs(a.point + b.point) > 0.001)) return null;
  if (market.key === "totals" && (a.point === null || a.point !== b.point)) return null;
  try { return calculateMargin([a.price, b.price]); } catch { return null; }
}

export function probabilityEdge(price: number, estimatePercent: number) {
  if (!Number.isFinite(estimatePercent) || estimatePercent < 0 || estimatePercent > 100) throw new RangeError("Enter a probability from 0 to 100.");
  const implied = impliedProbability(price), estimated = estimatePercent / 100;
  return { implied, estimated, edge: estimated - implied, expectedReturn: estimated * price - 1 };
}
