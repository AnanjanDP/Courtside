"use client";

import Link from "next/link";
import { ArrowLeft, ArrowUpRight } from "lucide-react";
import { useState } from "react";
import { FeedLoading, FeedNotice } from "@/components/nba/feed-state";
import { useNbaResource } from "@/components/nba/use-nba-resource";
import { averageMetric, currentSeasonYear, recentTrend, shootingPercentage, type TrendMetric } from "@/lib/nba/analytics";
import { formatDate, type GameLogEntry, type PlayerProfile } from "@/lib/nba/types";

const metrics: { key: TrendMetric; label: string; short: string }[] = [
  { key: "points", label: "Points", short: "PTS" },
  { key: "rebounds", label: "Rebounds", short: "REB" },
  { key: "assists", label: "Assists", short: "AST" },
];
const number = (value: number | null, digits = 1) => value === null ? "—" : value.toFixed(digits);
const percent = (value: number | null) => value === null ? "—" : `${value.toFixed(1)}%`;
const shortDate = (date: string) => formatDate(date, { month: "short", day: "numeric" });

function TrendChart({ games, metric }: { games: GameLogEntry[]; metric: TrendMetric }) {
  const points = recentTrend(games, metric);
  if (!points.length) return <p className="calc-description">No recent game data is available.</p>;
  const ceiling = Math.max(5, Math.ceil(Math.max(...points.map((point) => point.value)) / 5) * 5);
  const x = (index: number) => points.length === 1 ? 315 : 42 + index * 550 / (points.length - 1);
  const y = (value: number) => 170 - value / ceiling * 145;
  const line = points.map((point, index) => `${x(index)},${y(point.value)}`).join(" ");
  return (
    <svg className="trend-chart" viewBox="0 0 620 207" role="img" aria-label={`Recent ${metric} by game. Values are also in the game log below.`}>
      {[0, 0.5, 1].map((fraction) => <g key={fraction}>
        <line x1="42" x2="592" y1={y(ceiling * fraction)} y2={y(ceiling * fraction)} className="chart-grid" />
        <text x="32" y={y(ceiling * fraction) + 4} textAnchor="end">{Number((ceiling * fraction).toFixed(1))}</text>
      </g>)}
      <polyline points={line} className="chart-line" />
      {points.map((point, index) => <g key={point.id}>
        <circle cx={x(index)} cy={y(point.value)} r="4.5" className="chart-point"><title>{shortDate(point.date)} · {point.value}</title></circle>
        {(points.length <= 5 || index % 2 === 0 || index === points.length - 1) &&
          <text x={x(index)} y="195" textAnchor="middle">{shortDate(point.date)}</text>}
      </g>)}
    </svg>
  );
}

export function PlayerProfileView({ id }: { id: string }) {
  const [year, setYear] = useState("");
  const [type, setType] = useState("Regular Season");
  const [metric, setMetric] = useState<TrendMetric>("points");
  const [limit, setLimit] = useState(15);
  const profile = useNbaResource<PlayerProfile>("player-profile", { player: id });
  const log = useNbaResource<GameLogEntry[]>("player-log", { player: id, ...(year ? { season: year } : {}) });
  const player = profile.response?.data;
  const all = log.response?.data ?? [];
  const types = ["Regular Season", "Postseason", "Preseason"].filter((name) => all.some((game) => game.seasonType.includes(name)));
  const selectedType = types.includes(type) ? type : types[0] ?? type;
  const games = all.filter((game) => game.seasonType.includes(selectedType));
  const current = currentSeasonYear();
  return (
    <div className="page-container dashboard analytics-page">
      <Link href="/statistics" className="back-link"><ArrowLeft size={16} /> Team & player stats</Link>
      {profile.loading && <FeedLoading />}
      <FeedNotice error={profile.error} stale={profile.response?.stale} retry={profile.retry} />
      <div className="dashboard-heading">
        <div><div className="section-eyebrow"><span className="eyebrow-line" /> NBA · PLAYER PROFILE</div>
          <h1>{player?.name ?? "Player profile"}</h1>
          <p>{player ? [player.position, player.jersey && `#${player.jersey}`, player.height, player.weight].filter(Boolean).join(" · ") : "Explore player performance and game history."}</p>
        </div>
      </div>
      <div className="analytics-controls">
        <div className="calc-field"><label htmlFor="season">Season</label>
          <select id="season" value={year} onChange={(event) => { setYear(event.target.value); setLimit(15); }}>
            <option value="">Current season</option>
            {Array.from({ length: 6 }, (_, index) => current - index - 1).map((value) =>
              <option key={value} value={value}>{value - 1}–{String(value).slice(-2)}</option>)}
          </select>
        </div>
        <div className="calc-field"><label htmlFor="season-type">Competition</label>
          <select id="season-type" value={selectedType} onChange={(event) => { setType(event.target.value); setLimit(15); }} disabled={!types.length}>
            {!types.length && <option value={selectedType}>Regular Season</option>}
            {types.map((name) => <option key={name}>{name}</option>)}
          </select>
        </div>
      </div>
      {log.loading && <FeedLoading />}
      <FeedNotice error={log.error} stale={log.response?.stale} retry={log.retry} />
      {log.response && (!games.length ? <section className="quarter-panel"><p>No game logs available for this selection.</p></section> : <>
        <section className="quarter-panel">
          <div className="section-eyebrow">SEASON SUMMARY</div><h2>Performance averages</h2>
          <p className="stats-season">{games.length} games · {selectedType}</p>
          <div className="stat-tiles">
            {metrics.map(({ key, label }) => <div className="stat-tile" key={key}><span>{label} / game</span><strong>{number(averageMetric(games, key))}</strong></div>)}
            {([["fg", "Field goal %"], ["three", "Three-point %"], ["ft", "Free throw %"]] as const).map(([key, label]) =>
              <div className="stat-tile" key={key}><span>{label}</span><strong>{percent(shootingPercentage(games, key))}</strong></div>)}
          </div>
        </section>
        <section className="quarter-panel">
          <div className="analytics-section-head"><div><div className="section-eyebrow">RECENT FORM</div><h2>Performance trend</h2></div>
            <div className="filter-tabs" aria-label="Trend metric">{metrics.map(({ key, short }) =>
              <button key={key} type="button" aria-pressed={metric === key} onClick={() => setMetric(key)}>{short}</button>)}</div>
          </div>
          <p className="stats-season">Last {recentTrend(games, metric).length} games with available values</p>
          <TrendChart games={games} metric={metric} />
        </section>
        <section className="quarter-panel">
          <div className="section-eyebrow">HISTORY</div><h2>Game log</h2>
          <div className="table-scroll"><table>
            <thead><tr>{["Date", "Opponent", "Result", "MIN", "PTS", "REB", "AST", "FG", "3PT", "FT"].map((label) => <th key={label}>{label}</th>)}</tr></thead>
            <tbody>{games.slice(0, limit).map((game) => <tr key={game.id}>
              <th scope="row"><Link className="table-link" href={`/games/${game.id}`}>{shortDate(game.date)} <ArrowUpRight size={13} /></Link></th>
              <td>{game.home ? "vs" : "@"} {game.opponent}</td><td>{game.result} {game.score}</td>
              <td>{number(game.minutes, 0)}</td><td>{game.points ?? "—"}</td><td>{game.rebounds ?? "—"}</td><td>{game.assists ?? "—"}</td>
              {[game.fg, game.three, game.ft].map((value, index) => <td key={index}>{value ? value.join("-") : "—"}</td>)}
            </tr>)}</tbody>
          </table></div>
          {limit < games.length && <button className="analytics-button" onClick={() => setLimit((value) => value + 25)}>Show more games</button>}
        </section>
      </>)}
    </div>
  );
}
