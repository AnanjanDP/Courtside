"use client";

import Link from "next/link";
import { RefreshCw } from "lucide-react";
import { useState, useSyncExternalStore } from "react";
import { FeedLoading, FeedNotice } from "@/components/nba/feed-state";
import { useNbaResource } from "@/components/nba/use-nba-resource";
import { calculateExpectedValue, calculatePayout, decimalToAmerican } from "@/lib/odds/calculations";
import { analyzeMarket, matchOddsEvent, probabilityEdge, type MarketKey } from "@/lib/odds/markets";
import type { OddsApiBoard } from "@/lib/odds/odds-api";
import { easternDate, isIsoDate, type GameDetail, type NbaGame } from "@/lib/nba/types";

const subscribe = (notify: () => void) => {
  const timer = window.setInterval(notify, 60_000);
  return () => window.clearInterval(timer);
};
const todaySnapshot = () => easternDate();
const serverSnapshot = () => "";
const markets: { key: MarketKey; label: string }[] = [
  { key: "h2h", label: "Moneyline" }, { key: "spreads", label: "Spread" }, { key: "totals", label: "Total" },
];
const pct = (value: number) => `${(value * 100).toFixed(1)}%`;
const money = (value: number) => new Intl.NumberFormat("en-US", { style: "currency", currency: "USD" }).format(value);
const price = (value: number) => {
  const american = Math.round(decimalToAmerican(value));
  return `${american > 0 ? "+" : ""}${american}`;
};
const line = (value: number | null, key: MarketKey) => value === null ? "" : key === "spreads" && value > 0 ? ` +${value}` : ` ${value}`;
const timestamp = (value?: string | null) => {
  if (!value) return "Book timestamp unavailable";
  return new Intl.DateTimeFormat("en-US", { timeZone: "America/New_York", month: "short", day: "numeric", hour: "numeric", minute: "2-digit" }).format(new Date(value)) + " ET";
};

export function MarketsView() {
  const today = useSyncExternalStore(subscribe, todaySnapshot, serverSnapshot);
  const [dateChoice, setDateChoice] = useState("");
  const date = dateChoice || today;
  const [source, setSource] = useState<"espn" | "odds-api">("espn");
  const [gameId, setGameId] = useState("");
  const [marketKey, setMarketKey] = useState<MarketKey>("h2h");
  const [selection, setSelection] = useState("");
  const [estimate, setEstimate] = useState("");
  const [stake, setStake] = useState("100");
  const status = useNbaResource<OddsApiBoard>("status", {}, 0, "/api/markets");
  const board = useNbaResource<NbaGame[]>(isIsoDate(date) ? "scoreboard" : null, { date }, source === "espn" ? 120_000 : 0);
  const optional = useNbaResource<OddsApiBoard>(source === "odds-api" ? "odds-api" : null, {}, 0, "/api/markets");
  const games = (board.response?.data ?? []).filter((game) => game.status !== "other");
  const game = games.find((item) => item.id === gameId) ?? games[0];
  const detail = useNbaResource<GameDetail>(source === "espn" && game ? "game" : null, { id: game?.id ?? "" }, 120_000);
  const matched = game && optional.response ? matchOddsEvent(game, optional.response.data.events) : null;
  const books = source === "espn" ? (detail.response?.data.game.markets.length ? detail.response.data.game.markets : game?.markets ?? []) : matched?.books ?? [];
  const rows = books.flatMap((book) => {
    const market = book.markets.find((item) => item.key === marketKey);
    const analysis = market && analyzeMarket(market);
    return market && analysis ? [{ book, market, analysis }] : [];
  });
  const choices = rows.flatMap(({ book, market, analysis }) => market.outcomes.map((outcome, index) => ({
    id: `${book.key}:${index}`, book, outcome, implied: analysis.probabilities[index], noVig: analysis.noVigProbabilities[index],
  })));
  const chosen = choices.find((choice) => choice.id === selection) ?? choices[0];
  let edge: ReturnType<typeof probabilityEdge> | null = null;
  let error = "";
  if (estimate.trim() && chosen) {
    try { edge = probabilityEdge(chosen.outcome.price, Number(estimate)); }
    catch { error = "Enter a probability between 0 and 100."; }
  }
  const stakeValue = Number(stake);
  const validStake = stake.trim() !== "" && Number.isFinite(stakeValue) && stakeValue > 0 && stakeValue < 1e12;
  const payout = chosen && validStake ? calculatePayout(stakeValue, chosen.outcome.price) : null;
  const expected = chosen && validStake && edge ? calculateExpectedValue(stakeValue, chosen.outcome.price, edge.estimated) : null;
  const refresh = () => { board.retry(); if (source === "espn") detail.retry(); else optional.retry(); };
  return (
    <div className="page-container dashboard markets-page">
      <div className="dashboard-heading"><div><div className="section-eyebrow"><span className="eyebrow-line" /> NBA · ODDS ANALYSIS</div>
        <h1>NBA odds analysis</h1><p>Compare available prices and evaluate your own probability estimates.</p>
      </div></div>
      <section className="quarter-panel market-controls">
        <div className="calc-field"><label htmlFor="market-date">Game date · ET</label>
          <input id="market-date" type="date" value={date} onChange={(event) => { setDateChoice(event.target.value); setGameId(""); setSelection(""); setEstimate(""); }} /></div>
        <div className="calc-field"><label htmlFor="market-source">Odds source</label>
          <select id="market-source" value={source} onChange={(event) => { setSource(event.target.value as typeof source); setSelection(""); setEstimate(""); }}>
            <option value="espn">ESPN public feed</option>
            <option value="odds-api" disabled={!status.response?.data.configured}>The Odds API{!status.response?.data.configured ? " · key required" : ""}</option>
          </select></div>
        <div className="calc-field"><label htmlFor="market-game">Game</label>
          <select id="market-game" value={game?.id ?? ""} disabled={!game} onChange={(event) => { setGameId(event.target.value); setSelection(""); setEstimate(""); }}>
            {!game && <option value="">No games available</option>}
            {games.map((item) => <option key={item.id} value={item.id}>{item.away.abbreviation} at {item.home.abbreviation} · {item.statusDetail}</option>)}
          </select></div>
        <button className="analytics-button" type="button" onClick={refresh}><RefreshCw size={15} /> Refresh</button>
      </section>
      <p className="stats-season market-note">{source === "espn" ? "ESPN refreshes every 2 minutes while visible. Prices may be delayed or unavailable."
        : "The Odds API uses credits on refresh. Results are cached for 15 minutes and refresh manually."}</p>
      {(source === "espn" ? detail.response?.updatedAt : optional.response?.updatedAt) &&
        <p className="stats-season">Feed fetched · {timestamp(source === "espn" ? detail.response?.updatedAt : optional.response?.updatedAt)}</p>}
      {source === "odds-api" && optional.response && <p className="stats-season">Last request cost · {optional.response.data.cost ?? "—"} credits · Remaining · {optional.response.data.remaining ?? "—"}</p>}
      {board.loading && <FeedLoading />}
      <FeedNotice error={board.error} stale={board.response?.stale} retry={board.retry} />
      {source === "odds-api" && <FeedNotice error={optional.error} stale={optional.response?.stale} retry={optional.retry} />}
      {source === "espn" && <FeedNotice error={detail.error} stale={detail.response?.stale} retry={detail.retry} />}
      {!board.loading && !game && !board.error && <section className="quarter-panel">No NBA games found for this date.</section>}
      {game && <>
        <section className="quarter-panel">
          <div className="section-eyebrow">PRICE COMPARISON</div><h2>{game.away.city} {game.away.name} at {game.home.city} {game.home.name}</h2>
          <div className="filter-tabs" aria-label="Market type">{markets.map(({ key, label }) =>
            <button key={key} type="button" aria-pressed={marketKey === key} onClick={() => { setMarketKey(key); setSelection(""); setEstimate(""); }}>{label}</button>)}</div>
          {game.status === "final" && <p className="stats-season">Final game · displayed prices may be closing prices.</p>}
          {(source === "espn" && detail.loading) || (source === "odds-api" && optional.loading) ? <FeedLoading /> : !rows.length ?
            <p className="calc-description">No complete {markets.find((item) => item.key === marketKey)?.label.toLowerCase()} prices are available for this game. Try another market or source.</p> :
            <div className="table-scroll"><table className="market-table">
              <thead><tr><th>Bookmaker</th><th>Outcome prices</th><th>Implied probability</th><th>Overround</th></tr></thead>
              <tbody>{rows.map(({ book, market, analysis }) => <tr key={book.key}>
                <th scope="row">{book.title}<small>{timestamp(book.updatedAt)}</small></th>
                <td>{market.outcomes.map((outcome) => <div key={outcome.name}>{outcome.name}{line(outcome.point, marketKey)} <strong>{price(outcome.price)}</strong></div>)}</td>
                <td>{analysis.probabilities.map((probability, index) => <div key={index}>{pct(probability)} <small>({pct(analysis.noVigProbabilities[index])} no-vig)</small></div>)}</td>
                <td>{pct(analysis.overround)}</td>
              </tr>)}</tbody>
            </table></div>}
          <p className="stats-season">Overround is the sum of both implied probabilities minus 100%. No-vig values use proportional normalization. Spread and total lines may differ by book.</p>
        </section>
        {chosen && <section className="quarter-panel">
          <div className="section-eyebrow">PROBABILITY WORKBENCH</div><h2>Compare your estimate</h2>
          <div className="market-estimate">
            <div className="calc-field"><label htmlFor="outcome">Book and outcome</label>
              <select id="outcome" value={chosen.id} onChange={(event) => { setSelection(event.target.value); setEstimate(""); }}>
                {choices.map((choice) => <option key={choice.id} value={choice.id}>{choice.book.title} · {choice.outcome.name}{line(choice.outcome.point, marketKey)} · {price(choice.outcome.price)}</option>)}
              </select></div>
            <div className="calc-field"><label htmlFor="estimate">Independent probability (%)</label>
              <input id="estimate" type="number" min="0" max="100" step="any" placeholder="e.g. 55" value={estimate} onChange={(event) => setEstimate(event.target.value)} /></div>
            <div className="calc-field"><label htmlFor="market-stake">Stake (USD)</label>
              <input id="market-stake" type="number" min="0.01" step="any" value={stake} onChange={(event) => setStake(event.target.value)} /></div>
          </div>
          {error && <p role="alert" className="feed-notice">{error}</p>}
          {!validStake && <p role="alert" className="feed-notice">Enter a positive stake below 1 trillion USD.</p>}
          <div className="stat-tiles">
            <div className="stat-tile"><span>Market implied</span><strong>{pct(chosen.implied)}</strong></div>
            <div className="stat-tile"><span>No-vig implied</span><strong>{pct(chosen.noVig)}</strong></div>
            <div className="stat-tile"><span>Edge vs implied</span><strong>{edge ? `${(edge.edge * 100).toFixed(1)} pp` : "—"}</strong></div>
            <div className="stat-tile"><span>Expected return / stake</span><strong>{edge ? pct(edge.expectedReturn) : "—"}</strong></div>
            <div className="stat-tile"><span>Potential profit</span><strong>{payout ? money(payout.profit) : "—"}</strong></div>
            <div className="stat-tile"><span>Potential total return</span><strong>{payout ? money(payout.totalReturn) : "—"}</strong></div>
            <div className="stat-tile"><span>Expected net value</span><strong>{expected ? money(expected.expectedValue) : "—"}</strong></div>
          </div>
          <p className="stats-season">Your estimate is independent input. Expected return assumes the quoted price is available and the estimate is accurate.</p>
        </section>}
        <Link className="all-scores-link" href={`/games/${game.id}`}>View game details →</Link>
      </>}
      <section className="quarter-panel">
        <div className="section-eyebrow">OPTIONAL TOOL</div>
        <h2>Odds calculator</h2>
        <p className="calc-description">Enter your own odds to convert formats, calculate payouts or explore parlays.</p>
        <Link href="/odds/calculator" className="all-scores-link">Open odds calculator →</Link>
      </section>
    </div>
  );
}
