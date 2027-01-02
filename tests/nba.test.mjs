import test from "node:test";
import assert from "node:assert/strict";
import { mapScoreboard, mapStandings, mapTeamStats, mapPlayerStats, mapGameDetail, mapTeamSchedule, mapNews, mapInjuries } from "../src/lib/nba/espn-adapter.ts";
import { easternDate, isIsoDate, shiftDate } from "../src/lib/nba/types.ts";
import { getNbaResource, NbaServiceError } from "../src/lib/nba/service.ts";

const team = (id, abbreviation) => ({ id, abbreviation, location: "Boston", name: "Celtics", logo: "https://example.com/logo.png" });
const event = {
  id: "123", date: "2026-12-30T00:00:00Z",
  competitions: [{
    status: { period: 2, displayClock: "05:12", type: { state: "in", name: "STATUS_IN_PROGRESS", shortDetail: "5:12 - 2nd" } },
    venue: { fullName: "Arena" },
    competitors: [
      { homeAway: "home", team: team("2", "BOS"), score: "45", linescores: [{ value: 25 }, { value: 20 }], records: [{ summary: "20-5" }] },
      { homeAway: "away", team: team("1", "ATL"), score: "40", linescores: [{ value: 20 }, { value: 20 }] },
    ],
  }],
};

test("maps live games using explicit scores and Eastern dates", () => {
  const [game] = mapScoreboard({ events: [event] });
  assert.equal(game.status, "live");
  assert.equal(game.date, "2026-12-29");
  assert.equal(game.homeScore, 45);
  assert.equal(game.away.abbreviation, "ATL");
  assert.equal(game.home.record, "20-5");
  assert.deepEqual(game.homeQuarters, [25, 20]);
  assert.deepEqual(mapScoreboard({ events: [] }), []);
  assert.throws(() => mapScoreboard({}), /Unexpected/);
});

test("maps upcoming, postponed, and detailed games", () => {
  const competition = event.competitions[0];
  const scheduled = { ...event, competitions: [{ ...competition, status: { type: { state: "pre", name: "STATUS_SCHEDULED" } } }] };
  assert.equal(mapScoreboard({ events: [scheduled] })[0].homeScore, null);
  const postponed = { ...event, competitions: [{ ...competition, status: { type: { state: "post", name: "STATUS_POSTPONED", shortDetail: "Postponed" } } }] };
  assert.equal(mapScoreboard({ events: [postponed] })[0].status, "other");
  const detail = mapGameDetail({ header: event, boxscore: { players: [{ team: team("2", "BOS"), statistics: [{ labels: ["PTS"], athletes: [{ athlete: { id: "9", displayName: "Player" }, stats: ["12"] }] }] }] } });
  assert.equal(detail.game.id, "123");
  assert.equal(detail.box[0].players[0].values[0], "12");
});

test("maps game team statistics by team ID", () => {
  const detail = mapGameDetail({ header: event, boxscore: { teams: [{ team: team("2", "BOS"), statistics: [
    { name: "fieldGoalsMade-fieldGoalsAttempted", label: "FG", displayValue: "40-88" },
    { name: "assists", label: "Assists", displayValue: "28" },
  ] }] } });
  assert.equal(detail.teamStats[0].teamId, "2");
  assert.equal(detail.teamStats[0].stats[0].value, "40-88");
  assert.equal(detail.teamStats[0].stats[1].name, "assists");
});

test("maps team schedule score objects and orders games by start time", () => {
  const competition = event.competitions[0];
  const final = { ...event, competitions: [{ ...competition, status: { type: { state: "post" } },
    competitors: competition.competitors.map((team) => ({ ...team, score: { value: Number(team.score) } })) }] };
  const later = { ...final, id: "124", date: "2027-01-02T00:00:00Z" };
  const games = mapTeamSchedule({ events: [later, final] });
  assert.deepEqual(games.map((game) => game.id), ["123", "124"]);
  assert.equal(games[0].homeScore, 45);
  assert.equal(games[0].status, "final");
});

test("maps linked news headlines and identifies roster news", () => {
  const article = (headline, href) => ({ headline, links: { web: { href } }, published: "2026-12-30T12:00:00Z" });
  const news = mapNews({ articles: [article("Celtics trade for forward", "http://www.espn.com/nba/story/1"),
    article("Lakers win in overtime", "https://www.espn.com/nba/story/2"), article("Missing link", "")] });
  assert.equal(news.length, 2);
  assert.equal(news[0].isTransaction, true);
  assert.equal(news[0].url, "https://www.espn.com/nba/story/1");
  assert.equal(news[1].isTransaction, false);
});

test("maps injury status and reported reasons by team", () => {
  const teams = mapInjuries({ injuries: [{ id: "2", injuries: [
    { id: "10", status: "Out", athlete: { displayName: "Player One" }, details: { side: "Left", type: "Knee" }, shortComment: "Left knee inflammation." },
    { id: "11", status: "Day-To-Day", athlete: { displayName: "Player Two" }, details: { type: "Rest" } },
    { id: "12", status: "Active", athlete: { displayName: "Player Three" } },
  ] }] });
  assert.equal(teams[0].teamId, "2");
  assert.equal(teams[0].injuries.length, 2);
  assert.equal(teams[0].injuries[0].reason, "Left Knee");
  assert.equal(teams[0].injuries[0].comment, "Left knee inflammation.");
  assert.equal(teams[0].injuries[1].reason, "Rest");
  assert.throws(() => mapInjuries({}), /Unexpected/);
});

test("maps standings and season statistics", () => {
  const [conference] = mapStandings({ children: [{ name: "East", standings: { entries: [{ team: team("2", "BOS"), stats: [
    { name: "wins", value: 20 }, { name: "losses", value: 5 }, { name: "winPercent", value: 0.8 }, { name: "overall", summary: "20-5" },
  ] }] } }] });
  assert.equal(conference.entries[0].wins, 20);
  assert.equal(conference.entries[0].team.record, "20-5");
  assert.deepEqual(mapTeamStats({ results: { stats: [{ categories: [{ stats: [{ name: "avgPoints", displayName: "Points", displayValue: "110.0" }] }] }] } }), [{ name: "avgPoints", label: "Points", value: "110.0" }]);
  assert.equal(mapTeamStats({ results: { stats: { categories: [{ stats: [{ name: "avgPoints", displayValue: "110.0" }] }] } } })[0].value, "110.0");
  assert.equal(mapPlayerStats({ statistics: { names: ["avgPoints"], labels: ["PTS"], splits: [{ displayName: "Regular Season", stats: ["25.0"] }] } }).stats[0].value, "25.0");
});

test("validates and shifts dates", () => {
  assert.equal(isIsoDate("2026-02-30"), false);
  assert.equal(isIsoDate("2026-12-30"), true);
  assert.equal(shiftDate("2026-12-31", 1), "2027-01-01");
  assert.equal(easternDate(new Date("2026-12-30T02:00:00Z")), "2026-12-29");
});

test("service caches and coalesces requests, validates input and handles rate limits", async (context) => {
  let calls = 0;
  context.mock.method(globalThis, "fetch", async () => {
    calls++;
    return new Response(JSON.stringify({ events: [event] }), { status: 200 });
  });
  const params = new URLSearchParams({ date: "2026-12-29" });
  const [first, second] = await Promise.all([getNbaResource("scoreboard", params), getNbaResource("scoreboard", params)]);
  assert.equal(calls, 1);
  assert.equal(first.data, second.data);
  await getNbaResource("scoreboard", params);
  assert.equal(calls, 1);
  await assert.rejects(getNbaResource("scoreboard", new URLSearchParams({ date: "bad" })), NbaServiceError);
  await assert.rejects(getNbaResource("team-stats", new URLSearchParams({ team: "bad" })), NbaServiceError);
  globalThis.fetch = async () => new Response("", { status: 429, headers: { "retry-after": "30" } });
  await assert.rejects(getNbaResource("scoreboard", new URLSearchParams({ date: "2026-12-30" })), (error) => error.status === 429 && error.retryAfter === 30);
});
