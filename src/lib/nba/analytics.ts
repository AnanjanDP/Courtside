import type { GameLogEntry } from "./types.ts";

export type TrendMetric = "points" | "rebounds" | "assists";

export function averageMetric(games: GameLogEntry[], metric: TrendMetric): number | null {
  const values = games.map((game) => game[metric]).filter((value): value is number => value !== null);
  return values.length ? values.reduce((sum, value) => sum + value, 0) / values.length : null;
}

export function shootingPercentage(games: GameLogEntry[], metric: "fg" | "three" | "ft"): number | null {
  const attempts = games.map((game) => game[metric]).filter((value): value is [number, number] => value !== null);
  const made = attempts.reduce((sum, value) => sum + value[0], 0);
  const total = attempts.reduce((sum, value) => sum + value[1], 0);
  return total ? 100 * made / total : null;
}

export function currentSeasonYear(now = new Date()) {
  const parts = new Intl.DateTimeFormat("en-US", { timeZone: "America/New_York", year: "numeric", month: "numeric" }).formatToParts(now);
  const year = Number(parts.find((part) => part.type === "year")?.value);
  const month = Number(parts.find((part) => part.type === "month")?.value);
  return month >= 7 ? year + 1 : year;
}

export function recentTrend(games: GameLogEntry[], metric: TrendMetric) {
  return games.filter((game) => game[metric] !== null).slice(0, 10).reverse()
    .map((game) => ({ id: game.id, date: game.date, value: game[metric]! }));
}
