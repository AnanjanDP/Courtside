import test from "node:test";
import assert from "node:assert/strict";
import { analyzeMarket, mapEspnBooks, mapOddsApiEvents, matchOddsEvent, probabilityEdge } from "../src/lib/odds/markets.ts";
import { getOddsApiBoard, oddsApiStatus } from "../src/lib/odds/odds-api.ts";

test("maps ESPN closing prices and rejects incomplete markets", () => {
  const books = mapEspnBooks([{
    provider: { id: "100", name: "Draft Kings" },
    moneyline: { home: { close: { odds: "-150" } }, away: { close: { odds: "+130" } } },
    pointSpread: { home: { close: { line: "-3.5", odds: "-110" } }, away: { close: { line: "+3.5", odds: "-110" } } },
    overUnder: 220.5, overOdds: -110, underOdds: -110,
  }, { provider: { name: "Incomplete" }, homeTeamOdds: { moneyLine: -110 } }], "Boston", "Chicago");
  assert.equal(books.length, 1);
  assert.deepEqual(books[0].markets.map((market) => market.key), ["h2h", "spreads", "totals"]);
  assert.equal(books[0].markets[0].outcomes[0].price, 1 + 100 / 150);
  const margin = analyzeMarket(books[0].markets[2]);
  assert.ok(Math.abs(margin.overround - 1 / 21) < 1e-10);
  assert.equal(analyzeMarket({ key: "spreads", outcomes: [
    { name: "A", price: 1.9, point: -3 }, { name: "B", price: 1.9, point: 4 },
  ] }), null);
});

test("normalizes multi-book events and matches only unambiguous games", () => {
  const events = mapOddsApiEvents([{
    id: "event", home_team: "Los Angeles Clippers", away_team: "Boston Celtics", commence_time: "2026-12-30T23:00:00Z",
    bookmakers: [{ key: "book", title: "Book", last_update: "2026-12-30T22:00:00Z", markets: [
      { key: "h2h", outcomes: [{ name: "Los Angeles Clippers", price: 1.8 }, { name: "Boston Celtics", price: 2.1 }] },
      { key: "totals", outcomes: [{ name: "Over", price: 1, point: 220 }, { name: "Under", price: 1.9, point: 220 }] },
    ] }],
  }]);
  const game = { home: { city: "LA", name: "Clippers" }, away: { city: "Boston", name: "Celtics" }, startTime: "2026-12-30T23:05:00Z" };
  assert.equal(events[0].books[0].markets.length, 1);
  assert.equal(matchOddsEvent(game, events)?.id, "event");
  assert.equal(matchOddsEvent(game, [...events, ...events]), null);
  assert.equal(matchOddsEvent({ ...game, startTime: "2026-12-31T23:00:00Z" }, events), null);
  const edge = probabilityEdge(2, 55);
  assert.ok(Math.abs(edge.edge - 0.05) < 1e-10);
  assert.ok(Math.abs(edge.expectedReturn - 0.1) < 1e-10);
  assert.throws(() => probabilityEdge(2, 101));
});

test("optional provider is disabled without a key and caches a configured request", async (context) => {
  const previous = process.env.ODDS_API_KEY;
  try {
    delete process.env.ODDS_API_KEY;
    assert.equal(oddsApiStatus().data.configured, false);
    assert.equal((await getOddsApiBoard()).data.configured, false);
    process.env.ODDS_API_KEY = "test-key";
    let calls = 0;
    context.mock.method(globalThis, "fetch", async (_url, options) => {
      calls++;
      assert.equal(options.headers["x-api-key"], "test-key");
      return new Response("[]", { headers: { "x-requests-remaining": "497", "x-requests-last": "3" } });
    });
    const [a, b] = await Promise.all([getOddsApiBoard(), getOddsApiBoard()]);
    assert.equal(calls, 1);
    assert.equal(a.data.remaining, 497);
    assert.equal(b.data.cost, 3);
    await getOddsApiBoard();
    assert.equal(calls, 1);
  } finally {
    if (previous === undefined) delete process.env.ODDS_API_KEY;
    else process.env.ODDS_API_KEY = previous;
  }
});
