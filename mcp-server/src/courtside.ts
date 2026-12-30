export type Feed<T> = { data: T; updatedAt: string; stale: boolean };
export type Game = {
  id: string; date: string; startTime: string; status: string;
  home: { city: string; name: string }; away: { city: string; name: string }; markets: unknown[];
};
export type LogGame = {
  id: string; date: string; seasonType: string; points: number | null; rebounds: number | null;
  assists: number | null; fg: [number, number] | null; three: [number, number] | null; ft: [number, number] | null;
};
type OddsEvent = {
  id: string; homeTeam: string; awayTeam: string; commenceTime: string;
  books: { markets: { key: string }[] }[];
};

export function easternToday(now = new Date()) {
  const parts = new Intl.DateTimeFormat("en-US", { timeZone: "America/New_York", year: "numeric", month: "2-digit", day: "2-digit" }).formatToParts(now);
  const part = (name: string) => parts.find((item) => item.type === name)?.value ?? "";
  return `${part("year")}-${part("month")}-${part("day")}`;
}

export class CourtsideError extends Error {}

export class CourtsideClient {
  private base: URL;
  constructor(base = process.env.COURTSIDE_API_URL ?? "http://localhost:3000", private fetcher: typeof fetch = fetch) {
    this.base = new URL(base.endsWith("/") ? base : base + "/");
    if (!["http:", "https:"].includes(this.base.protocol)) throw new Error("Courtside URL must use HTTP or HTTPS.");
  }

  async nba<T>(resource: string, params: Record<string, string> = {}): Promise<Feed<T>> {
    const url = new URL("api/nba", this.base);
    url.search = new URLSearchParams({ resource, ...params }).toString();
    return this.read<T>(url);
  }

  async oddsApi(): Promise<Feed<{ configured: boolean; events: OddsEvent[] }>> {
    const url = new URL("api/markets", this.base);
    url.searchParams.set("resource", "odds-api");
    return this.read(url);
  }

  private async read<T>(url: URL): Promise<Feed<T>> {
    try {
      const response = await this.fetcher(url, { cache: "no-store", signal: AbortSignal.timeout(20_000) });
      if (!response.ok) throw new CourtsideError(`Courtside returned HTTP ${response.status}.`);
      const body = await response.json() as Feed<T>;
      if (!body || !("data" in body) || typeof body.updatedAt !== "string" || typeof body.stale !== "boolean") {
        throw new CourtsideError("Courtside returned an unexpected response.");
      }
      return body;
    } catch (error) {
      if (error instanceof CourtsideError) throw error;
      throw new CourtsideError("Courtside is unavailable. Try again later.");
    }
  }
}

const normalized = (value: string) => value.toLowerCase().replace(/[^a-z0-9]/g, "");
export function matchOdds(game: Game, events: OddsEvent[]) {
  const matchesTeam = (name: string, team: Game["home"]) => normalized(name) === normalized(`${team.city} ${team.name}`)
    || Boolean(normalized(team.name) && normalized(name).endsWith(normalized(team.name)));
  const matches = events.filter((event) => matchesTeam(event.homeTeam, game.home) && matchesTeam(event.awayTeam, game.away)
    && Math.abs(Date.parse(event.commenceTime) - Date.parse(game.startTime)) <= 6 * 60 * 60_000);
  return matches.length === 1 ? matches[0] : null;
}

export function summarizeLog(games: LogGame[]) {
  const regular = games.filter((game) => game.seasonType.includes("Regular Season"));
  const average = (key: "points" | "rebounds" | "assists") => {
    const values = regular.map((game) => game[key]).filter((value): value is number => typeof value === "number");
    return values.length ? values.reduce((sum, value) => sum + value, 0) / values.length : null;
  };
  const percentage = (key: "fg" | "three" | "ft") => {
    const totals = regular.reduce(([made, attempts], game) => [made + (game[key]?.[0] ?? 0), attempts + (game[key]?.[1] ?? 0)], [0, 0]);
    return totals[1] ? 100 * totals[0] / totals[1] : null;
  };
  return { games: regular.length, points: average("points"), rebounds: average("rebounds"), assists: average("assists"),
    fieldGoalPercent: percentage("fg"), threePointPercent: percentage("three"), freeThrowPercent: percentage("ft") };
}
