import { easternDate, type BoxTeam, type Conference, type GameDetail, type GameLogEntry, type NbaGame, type NbaNewsArticle, type NbaTeam, type Player, type PlayerProfile, type PlayerStats, type Shot, type Stat, type TeamInjuries } from "./types.ts";
import { mapEspnBooks } from "../odds/markets.ts";

type Obj = Record<string, unknown>;
const obj = (value: unknown): Obj => value !== null && typeof value === "object" && !Array.isArray(value) ? value as Obj : {};
const list = (value: unknown): unknown[] => Array.isArray(value) ? value : [];
const str = (value: unknown, fallback = "") => typeof value === "string" || typeof value === "number" ? String(value) : fallback;
const num = (value: unknown): number | null => {
  if ((typeof value !== "number" && typeof value !== "string") || str(value).trim() === "") return null;
  const parsed = Number(value);
  return Number.isFinite(parsed) ? parsed : null;
};

function requireList(value: unknown, label: string) {
  if (!Array.isArray(value)) throw new Error(`Unexpected ${label} response.`);
  return value as unknown[];
}

export function mapPlayerSearch(value: unknown) {
  return requireList(obj(value).items, "player search").map(obj)
    .filter((item) => item.type === "player" && item.league === "nba" && /^\d{1,12}$/.test(str(item.id)))
    .slice(0, 10).map((item) => ({
      id: str(item.id), name: str(item.displayName),
      team: str(obj(list(item.teamRelationships)[0]).displayName),
    }));
}

export function mapTeam(value: unknown, record = ""): NbaTeam {
  const team = obj(value);
  const logos = list(team.logos);
  const abbreviation = str(team.abbreviation).toUpperCase();
  return {
    id: str(team.id), city: str(team.location), name: str(team.name, str(team.shortDisplayName)),
    abbreviation, logo: str(team.logo, str(obj(logos[0]).href)), record: record || "—",
  };
}

function mapCompetition(eventValue: unknown, competitionValue: unknown): NbaGame {
  const event = obj(eventValue), competition = obj(competitionValue);
  const competitors = list(competition.competitors).map(obj);
  const home = competitors.find((item) => item.homeAway === "home");
  const away = competitors.find((item) => item.homeAway === "away");
  if (!home || !away || !str(event.id)) throw new Error("Unexpected game response.");
  const status = obj(competition.status ?? event.status);
  const statusType = obj(status.type);
  const state = str(statusType.state);
  const statusName = str(statusType.name);
  const gameStatus = /POSTPONED|CANCEL|SUSPEND|DELAY/.test(statusName) ? "other"
    : state === "in" ? "live" : state === "post" ? "final" : state === "pre" ? "upcoming" : "other";
  const dateString = str(event.date, str(competition.date));
  const date = new Date(dateString);
  const validDate = Number.isFinite(date.getTime());
  const homeTeam = mapTeam(home.team, str(obj(list(home.records)[0]).summary));
  const awayTeam = mapTeam(away.team, str(obj(list(away.records)[0]).summary));
  const teamName = (team: NbaTeam) => `${team.city} ${team.name}`;
  const quarters = (item: Obj) => list(item.linescores).map((line) => num(obj(line).value)).filter((n): n is number => n !== null);
  return {
    id: str(event.id), date: validDate ? easternDate(date) : "", startTime: validDate ? date.toISOString() : "",
    away: awayTeam, home: homeTeam, markets: mapEspnBooks(competition.odds, teamName(homeTeam), teamName(awayTeam)),
    status: gameStatus, statusDetail: str(statusType.shortDetail, str(statusType.description, "Unknown")),
    venue: str(obj(competition.venue).fullName, "Venue TBD"),
    time: validDate ? new Intl.DateTimeFormat("en-US", { timeZone: "America/New_York", hour: "numeric", minute: "2-digit" }).format(date) : "TBD",
    period: num(status.period) ?? 0, clock: str(status.displayClock),
    awayScore: gameStatus === "upcoming" ? null : num(away.score) ?? num(obj(away.score).value),
    homeScore: gameStatus === "upcoming" ? null : num(home.score) ?? num(obj(home.score).value),
    awayQuarters: quarters(away), homeQuarters: quarters(home),
  };
}

export function mapScoreboard(value: unknown): NbaGame[] {
  return requireList(obj(value).events, "scoreboard").map((item) => {
    const event = obj(item);
    return mapCompetition(event, list(event.competitions)[0]);
  });
}

export function mapTeamSchedule(value: unknown): NbaGame[] {
  return mapScoreboard(value).sort((a, b) => a.startTime.localeCompare(b.startTime));
}

export function mapNews(value: unknown): NbaNewsArticle[] {
  return requireList(obj(value).articles, "news").flatMap((entry) => {
    const article = obj(entry), headline = str(article.headline);
    const href = str(obj(obj(article.links).web).href);
    if (!headline || !/^https?:\/\//i.test(href)) return [];
    const url = href.replace(/^http:\/\//i, "https://");
    const isTransaction = /\b(trad(?:e|es|ed|ing)|waiv(?:e|es|ed|ing)|sign(?:s|ed|ing)?|free agents?|acquir(?:e|es|ed|ing)|roster moves?|buyouts?|transfers?)\b/i.test(headline);
    return [{ id: str(article.id, url), headline, url, published: str(article.published), isTransaction }];
  });
}

export function mapInjuries(value: unknown): TeamInjuries[] {
  return requireList(obj(value).injuries, "injury report").map((entry) => {
    const team = obj(entry);
    return { teamId: str(team.id), injuries: list(team.injuries).flatMap((item) => {
      const injury = obj(item), athlete = obj(injury.athlete), details = obj(injury.details);
      const player = str(athlete.displayName), status = str(injury.status);
      if (!player || !status || /^(active|healthy|available)$/i.test(status)) return [];
      const side = str(details.side), type = str(details.type);
      const reason = type ? [ /^(left|right)$/i.test(side) ? side : "", type ].filter(Boolean).join(" ") : "";
      return [{ id: str(injury.id, player), player, status, reason, comment: str(injury.shortComment), date: str(injury.date) }];
    }) };
  }).filter((team) => team.teamId);
}

export function mapStandings(value: unknown): Conference[] {
  return requireList(obj(value).children, "standings").map((child) => {
    const conference = obj(child);
    const entries = requireList(obj(conference.standings).entries, "standings entries").map((entry) => {
      const item = obj(entry);
      const stats = list(item.stats).map(obj);
      const stat = (name: string) => stats.find((s) => s.name === name);
      return {
        team: mapTeam(item.team, str(stat("overall")?.summary)),
        seed: num(stat("playoffSeed")?.value),
        wins: num(stat("wins")?.value), losses: num(stat("losses")?.value),
        winPercent: num(stat("winPercent")?.value), gamesBehind: str(stat("gamesBehind")?.displayValue, "—"),
        streak: str(stat("streak")?.displayValue, "—"),
      };
    }).sort((a, b) => (a.seed ?? Infinity) - (b.seed ?? Infinity) || (b.winPercent ?? -1) - (a.winPercent ?? -1));
    return { name: str(conference.name), entries };
  });
}

export function mapTeams(value: unknown): NbaTeam[] {
  const sport = list(obj(value).sports)[0];
  const league = list(obj(sport).leagues)[0];
  return requireList(obj(league).teams, "teams").map((item) => mapTeam(obj(item).team));
}

export function mapTeamStats(value: unknown): Stat[] {
  const raw = obj(obj(value).results).stats;
  const groups = Array.isArray(raw) ? raw : raw && typeof raw === "object" ? [raw] : null;
  if (!groups) throw new Error("Unexpected team statistics response.");
  return groups.flatMap((group) => list(obj(group).categories).flatMap((category) =>
    list(obj(category).stats).map((entry) => {
      const stat = obj(entry);
      return { name: str(stat.name), label: str(stat.displayName, str(stat.name)), value: str(stat.displayValue, "—") };
    }),
  ));
}

export function mapRoster(value: unknown): Player[] {
  return requireList(obj(value).athletes, "roster").map((entry) => {
    const player = obj(entry);
    return { id: str(player.id), name: str(player.displayName), position: str(obj(player.position).abbreviation), jersey: str(player.jersey) };
  }).filter((player) => player.id && player.name);
}

export function mapPlayerStats(value: unknown): PlayerStats {
  const statistics = obj(obj(value).statistics);
  const names = list(statistics.names), labels = list(statistics.labels);
  const splits = requireList(statistics.splits, "player statistics").map(obj);
  const season = splits.find((split) => split.displayName === "Regular Season") ?? splits[0];
  if (!season) return { season: "Season", stats: [] };
  return {
    season: str(season.displayName, "Season"),
    stats: list(season.stats).map((value, index) => ({ name: str(names[index]), label: str(labels[index]), value: str(value, "—") })),
  };
}

export function mapPlayerProfile(value: unknown): PlayerProfile {
  const player = obj(value);
  if (!str(player.id) || !str(player.displayName)) throw new Error("Unexpected player response.");
  return {
    id: str(player.id), name: str(player.displayName), position: str(obj(player.position).abbreviation),
    jersey: str(player.jersey), age: num(player.age), height: str(player.displayHeight),
    weight: str(player.displayWeight), active: player.active === true,
  };
}

export function mapGameLog(value: unknown): GameLogEntry[] {
  const root = obj(value);
  const names = requireList(root.names, "game log names").map((name) => str(name));
  if (!root.events || typeof root.events !== "object") throw new Error("Unexpected game log events response.");
  const metadata = (Array.isArray(root.events) ? Object.assign({}, ...root.events.map(obj)) : obj(root.events)) as Obj;
  return requireList(root.seasonTypes, "game log").flatMap((typeValue) => {
    const type = obj(typeValue);
    return list(type.categories).flatMap((category) => list(obj(category).events).flatMap((eventValue) => {
      const event = obj(eventValue), id = str(event.eventId), info = obj(metadata[id]);
      const date = new Date(str(info.gameDate));
      if (!id || !Number.isFinite(date.getTime())) return [];
      const stats = list(event.stats);
      const stat = (name: string) => num(stats[names.indexOf(name)]);
      const shooting = (name: string): [number, number] | null => {
        const value = str(stats[names.indexOf(name)]);
        const match = /^(\d+)-(\d+)$/.exec(value);
        return match && Number(match[1]) <= Number(match[2]) ? [Number(match[1]), Number(match[2])] : null;
      };
      return [{
        id, date: easternDate(date), opponent: str(obj(info.opponent).abbreviation, "—"),
        home: info.atVs === "vs", result: str(info.gameResult), score: str(info.score),
        seasonType: str(type.displayName), points: stat("points"), rebounds: stat("totalRebounds"),
        assists: stat("assists"), fgPct: stat("fieldGoalPct"), threePct: stat("threePointPct"),
        ftPct: stat("freeThrowPct"), minutes: stat("minutes"),
        fg: shooting("fieldGoalsMade-fieldGoalsAttempted"), three: shooting("threePointFieldGoalsMade-threePointFieldGoalsAttempted"),
        ft: shooting("freeThrowsMade-freeThrowsAttempted"),
      }];
    }));
  }).sort((a, b) => b.date.localeCompare(a.date) || b.id.localeCompare(a.id));
}

function mapShots(value: unknown): Shot[] {
  return list(value).flatMap((entry) => {
    const play = obj(entry), coordinate = obj(play.coordinate);
    const x = num(coordinate.x), y = num(coordinate.y), points = num(play.pointsAttempted);
    const description = str(play.text);
    if (play.shootingPlay !== true || x === null || y === null || x < 0 || x > 50 || y < -2 || y > 47
      || (points !== 2 && points !== 3) || /free throw/i.test(description)) return [];
    return [{
      id: str(play.id), playerId: str(obj(obj(list(play.participants)[0]).athlete).id),
      teamId: str(obj(play.team).id), x, y, made: play.scoringPlay === true, points, description,
    }];
  });
}

export function mapGameDetail(value: unknown): GameDetail {
  const root = obj(value), header = obj(root.header);
  const game = mapCompetition(header, list(header.competitions)[0]);
  const summaryMarkets = mapEspnBooks(root.pickcenter ?? root.odds, `${game.home.city} ${game.home.name}`, `${game.away.city} ${game.away.name}`);
  if (summaryMarkets.length) game.markets = summaryMarkets;
  const box = list(obj(root.boxscore).players).map((group): BoxTeam => {
    const teamGroup = obj(group);
    const stats = obj(list(teamGroup.statistics)[0]);
    return {
      team: mapTeam(teamGroup.team), labels: list(stats.labels).map((item) => str(item)),
      players: list(stats.athletes).map((entry) => {
        const player = obj(entry), athlete = obj(player.athlete);
        return { id: str(athlete.id), name: str(athlete.displayName), values: list(player.stats).map((item) => str(item, "—")) };
      }),
    };
  }).filter((team) => team.team.id && team.labels.length);
  const teamStats = list(obj(root.boxscore).teams).map((group) => {
    const team = obj(group);
    return { teamId: str(obj(team.team).id), stats: list(team.statistics).map((entry) => {
      const stat = obj(entry);
      return { name: str(stat.name), label: str(stat.label, str(stat.name)), value: str(stat.displayValue, "—") };
    }).filter((stat) => stat.name) };
  }).filter((team) => team.teamId && team.stats.length);
  return { game, box, shots: mapShots(root.plays), teamStats };
}
