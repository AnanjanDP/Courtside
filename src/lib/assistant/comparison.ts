import type { AssistantAnswer } from "./contracts";
import type { ToolConnection } from "./mcp";

const words: Record<string, number> = { one: 1, two: 2, three: 3, four: 4, five: 5, six: 6, seven: 7, eight: 8, nine: 9, ten: 10 };
const normalize = (name: string) => name.normalize("NFD").replace(/\p{M}/gu, "").toLowerCase().replace(/[^a-z0-9]/g, "");

type GameLine = { date: string; opponent: string; points: number | null; rebounds: number | null; assists: number | null };
type PlayerSample = { name: string; games: GameLine[]; stale: boolean };

function average(games: GameLine[], key: "points" | "rebounds" | "assists") {
  const values = games.map((game) => game[key]).filter((value): value is number => typeof value === "number" && Number.isFinite(value));
  return values.length ? values.reduce((sum, value) => sum + value, 0) / values.length : null;
}

function summarize(players: PlayerSample[], limit: number) {
  const lines = ["Regular-season comparison over the latest " + limit + " available games."];
  for (const player of players) {
    const stats = (["points", "rebounds", "assists"] as const).map((key) => {
      const value = average(player.games, key);
      return key + " " + (value === null ? "unavailable" : value.toFixed(1));
    });
    lines.push(player.name + " · " + player.games.length + " games\n" + stats.join(" · "));
  }
  for (const key of ["points", "rebounds", "assists"] as const) {
    const first = average(players[0].games, key), second = average(players[1].games, key);
    if (first === null || second === null) continue;
    const difference = Math.abs(first - second);
    lines.push(difference < 0.05 ? "Both players are level in " + key + " per game."
      : (first > second ? players[0].name : players[1].name) + " averages " + difference.toFixed(1) + " more " + key + " per game.");
  }
  if (players.some((player) => player.stale)) lines.push("Some source data may be stale.");
  return lines.join("\n\n");
}

// Calculate common last-N comparisons directly from the retrieved game logs.
export async function prepareComparison(question: string, connection: ToolConnection): Promise<AssistantAnswer | null> {
  const match = /^compare\s+(.+?)\s+and\s+(.+?)\s+(?:over|in|for|during)\s+(?:their\s+)?last\s+(\d+|one|two|three|four|five|six|seven|eight|nine|ten)\s+games\b/i.exec(question.trim());
  if (!match) return null;
  const remainder = question.trim().slice(match[0].length).trim();
  if (remainder && !/^[.!?]?$/.test(remainder)
    && !/^,?\s*(?:including|with|focusing on)\s+(?:points|rebounds|assists)(?:[\s,]+(?:and\s+)?(?:points|rebounds|assists))*[.!?]?$/i.test(remainder)) return null;
  const limit = words[match[3].toLowerCase()] ?? Number(match[3]);
  if (!Number.isInteger(limit) || limit < 1 || limit > 50) return null;
  try {
    const players = await Promise.all([match[1], match[2]].map(async (name) => {
      const result = await connection.call("search_players", { query: name.trim() });
      if (result.failed) return null;
      const data = (JSON.parse(result.text) as { data: { id: string; name: string }[] }).data;
      const matches = data.filter((player) => normalize(player.name) === normalize(name));
      return matches.length === 1 && /^\d{1,12}$/.test(matches[0].id) ? matches[0] : null;
    }));
    if (players.some((player) => !player) || players[0]?.id === players[1]?.id) return null;
    const results = await Promise.all(players.map(async (player) => {
      const result = await connection.call("get_player_stats", { player_id: player!.id, limit });
      if (result.failed) throw new Error("Player data unavailable.");
      const data = JSON.parse(result.text) as { gameLog: {
        data: { date: string; opponent: string; points: number | null; rebounds: number | null; assists: number | null;
          fg: unknown; three: unknown; ft: unknown }[]; updatedAt: string; stale: boolean;
      } };
      const games = data.gameLog.data.map(({ date, opponent, points, rebounds, assists }) =>
        ({ date, opponent, points, rebounds, assists }));
      return { name: player!.name, games, stale: data.gameLog.stale };
    }));
    const sources = players.map((player) => ({ label: player!.name + " game log", href: "/players/" + player!.id }));
    return { answer: summarize(results, limit), sources };
  } catch { return null; }
}
