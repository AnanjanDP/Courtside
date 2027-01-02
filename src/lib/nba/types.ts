import type { MarketBook } from "../odds/markets.ts";

export type GameStatus = "live" | "upcoming" | "final" | "other";

export type NbaTeam = {
  id: string;
  city: string;
  name: string;
  abbreviation: string;
  logo: string;
  record: string;
};

export type NbaGame = {
  id: string;
  startTime: string;
  markets: MarketBook[];
  date: string;
  away: NbaTeam;
  home: NbaTeam;
  status: GameStatus;
  statusDetail: string;
  venue: string;
  time: string;
  period: number;
  clock: string;
  awayScore: number | null;
  homeScore: number | null;
  awayQuarters: number[];
  homeQuarters: number[];
};

export type Standing = {
  team: NbaTeam;
  seed: number | null;
  wins: number | null;
  losses: number | null;
  winPercent: number | null;
  gamesBehind: string;
  streak: string;
};

export type Conference = { name: string; entries: Standing[] };
export type NbaNewsArticle = { id: string; headline: string; url: string; published: string; isTransaction: boolean };
export type NbaInjury = { id: string; player: string; status: string; reason: string; comment: string; date: string };
export type TeamInjuries = { teamId: string; injuries: NbaInjury[] };
export type Stat = { name: string; label: string; value: string };
export type Player = { id: string; name: string; position: string; jersey: string };
export type PlayerStats = { season: string; stats: Stat[] };
export type BoxPlayer = { id: string; name: string; values: string[] };
export type BoxTeam = { team: NbaTeam; labels: string[]; players: BoxPlayer[] };
export type Shot = { id: string; playerId: string; teamId: string; x: number; y: number; made: boolean; points: number; description: string };
export type GameTeamStats = { teamId: string; stats: Stat[] };
export type GameDetail = { game: NbaGame; box: BoxTeam[]; shots: Shot[]; teamStats?: GameTeamStats[] };
export type PlayerProfile = Player & { age: number | null; height: string; weight: string; active: boolean };
export type GameLogEntry = {
  id: string; date: string; opponent: string; home: boolean; result: string; score: string;
  seasonType: string; points: number | null; rebounds: number | null; assists: number | null;
  fgPct: number | null; threePct: number | null; ftPct: number | null; minutes: number | null;
  fg: [number, number] | null; three: [number, number] | null; ft: [number, number] | null;
};
export type ApiEnvelope<T> = { data: T; updatedAt: string; stale: boolean };

export function easternDate(now = new Date()) {
  const parts = new Intl.DateTimeFormat("en-US", {
    timeZone: "America/New_York", year: "numeric", month: "2-digit", day: "2-digit",
  }).formatToParts(now);
  const part = (type: string) => parts.find((item) => item.type === type)?.value ?? "";
  return `${part("year")}-${part("month")}-${part("day")}`;
}

export function isIsoDate(value: string) {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(value)) return false;
  const date = new Date(`${value}T12:00:00Z`);
  return Number.isFinite(date.getTime()) && date.toISOString().slice(0, 10) === value;
}

export function shiftDate(value: string, days: number) {
  const date = new Date(`${value}T12:00:00Z`);
  date.setUTCDate(date.getUTCDate() + days);
  return date.toISOString().slice(0, 10);
}

export function formatDate(date: string, options: Intl.DateTimeFormatOptions) {
  return new Intl.DateTimeFormat("en-US", { ...options, timeZone: "UTC" }).format(new Date(`${date}T12:00:00Z`));
}
