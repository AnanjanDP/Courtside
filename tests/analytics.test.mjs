import test from "node:test";
import assert from "node:assert/strict";
import { mapGameLog, mapGameDetail, mapPlayerProfile } from "../src/lib/nba/espn-adapter.ts";
import { averageMetric, currentSeasonYear, recentTrend, shootingPercentage } from "../src/lib/nba/analytics.ts";
import { getNbaResource } from "../src/lib/nba/service.ts";

const raw = {
  names: ["points", "totalRebounds", "assists", "fieldGoalsMade-fieldGoalsAttempted",
    "threePointFieldGoalsMade-threePointFieldGoalsAttempted", "freeThrowsMade-freeThrowsAttempted"],
  events: [{ "101": { gameDate: "2026-12-30T02:00:00Z", atVs: "vs", opponent: { abbreviation: "BOS" }, gameResult: "W", score: "110-100" },
    "102": { gameDate: "2026-12-28T02:00:00Z", atVs: "@", opponent: { abbreviation: "NYK" } } }],
  seasonTypes: [{ displayName: "2026-27 Regular Season", categories: [{ events: [
    { eventId: "102", stats: ["10", "4", "2", "4-10", "1-5", "1-2"] },
    { eventId: "101", stats: ["20", "6", "4", "8-12", "2-4", "2-2"] },
    { eventId: "missing", stats: [] },
  ] }] }],
};

test("maps historical logs and calculates weighted shooting and recent trends", () => {
  const games = mapGameLog(raw);
  assert.deepEqual(mapGameLog({ ...raw, events: raw.events[0] }), games);
  assert.equal(games.length, 2);
  assert.equal(games[0].id, "101");
  assert.equal(games[0].date, "2026-12-29");
  assert.equal(games[0].home, true);
  assert.equal(averageMetric(games, "points"), 15);
  assert.equal(shootingPercentage(games, "fg"), 100 * 12 / 22);
  assert.deepEqual(recentTrend(games, "assists").map((point) => point.value), [2, 4]);
  assert.equal(shootingPercentage([], "ft"), null);
  assert.equal(averageMetric([], "points"), null);
});

test("maps profiles and only valid field goal locations", () => {
  assert.equal(mapPlayerProfile({ id: "9", displayName: "Player", position: { abbreviation: "G" } }).position, "G");
  assert.throws(() => mapPlayerProfile({}), /Unexpected/);
  const team = { id: "1", abbreviation: "BOS" };
  const event = { id: "101", competitions: [{ competitors: [
    { homeAway: "home", team }, { homeAway: "away", team: { id: "2" } },
  ] }] };
  const play = { id: "p1", shootingPlay: true, pointsAttempted: 3, coordinate: { x: 5, y: 20 },
    participants: [{ athlete: { id: "9" } }], team: { id: "1" }, scoringPlay: true };
  const detail = mapGameDetail({ header: event, plays: [play, { ...play, coordinate: { x: -214748340, y: 0 } },
    { ...play, text: "free throw" }, { ...play, pointsAttempted: 1 }] });
  assert.equal(detail.shots.length, 1);
  assert.equal(detail.shots[0].playerId, "9");
  assert.equal(detail.shots[0].made, true);
});

test("validates season and player inputs and computes season year in Eastern time", async () => {
  assert.equal(currentSeasonYear(new Date("2026-07-01T01:00:00Z")), 2026);
  assert.equal(currentSeasonYear(new Date("2026-07-01T12:00:00Z")), 2027);
  await assert.rejects(getNbaResource("player-log", new URLSearchParams({ player: "9", season: "bad" })), (error) => error.status === 400);
  await assert.rejects(getNbaResource("player-profile", new URLSearchParams({ player: "../9" })), (error) => error.status === 400);
});
