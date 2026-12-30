"use client";

import Link from "next/link";
import { ArrowLeft, MapPin } from "lucide-react";
import { GameCard } from "@/components/nba/game-card";
import { FeedLoading, FeedNotice } from "@/components/nba/feed-state";
import { useNbaResource } from "@/components/nba/use-nba-resource";
import { formatDate, type GameDetail } from "@/lib/nba/types";
import { ShotChart } from "@/components/nba/shot-chart";

export function GameDetailView({ id }: { id: string }) {
  const feed = useNbaResource<GameDetail>("game", { id }, 60_000);
  const game = feed.response?.data.game;
  const quarters = game ? Math.max(game.awayQuarters.length, game.homeQuarters.length) : 0;
  return (
    <div className="page-container dashboard game-detail">
      <Link href={game?.date ? `/scores/${game.date}` : "/scores"} className="back-link"><ArrowLeft size={16} /> Scores & schedule</Link>
      {feed.loading && <FeedLoading />}
      <FeedNotice error={feed.error} stale={feed.response?.stale} retry={feed.retry} />
      {game && (
        <>
          <div className="dashboard-heading">
            <div>
              <div className="section-eyebrow"><span className="eyebrow-line" /> NBA · GAME DETAILS</div>
              <h1>{game.away.abbreviation} at {game.home.abbreviation}</h1>
              <p>{game.date && formatDate(game.date, { weekday: "long", month: "long", day: "numeric", year: "numeric" })} · {game.time} ET</p>
            </div>
          </div>
          <div className="demo-notice"><span className="demo-notice-dot" /> ESPN public feed</div>
          <Link className="all-scores-link" href="/markets">Explore market dashboard →</Link>
          <div className="detail-content">
            <GameCard game={game} featured={game.status === "live"} showDetails={false} />
            {quarters > 0 && (
              <section className="quarter-panel">
                <h2>Scoring by period</h2>
                <div className="table-scroll"><table>
                  <thead><tr><th>Team</th>{Array.from({ length: quarters }, (_, i) => <th key={i}>{i < 4 ? `Q${i + 1}` : `OT${i - 3}`}</th>)}<th>Total</th></tr></thead>
                  <tbody>{[{ team: game.away, scores: game.awayQuarters, total: game.awayScore }, { team: game.home, scores: game.homeQuarters, total: game.homeScore }].map(({ team, scores, total }) => (
                    <tr key={team.id}><th scope="row">{team.abbreviation}</th>{Array.from({ length: quarters }, (_, i) => <td key={i}>{scores[i] ?? "—"}</td>)}<td><strong>{total ?? "—"}</strong></td></tr>
                  ))}</tbody>
                </table></div>
              </section>
            )}
            {feed.response && <ShotChart shots={feed.response.data.shots} box={feed.response.data.box} />}
            {feed.response?.data.box.map((box) => (
              <section className="quarter-panel" key={box.team.id}>
                <h2>{box.team.city} {box.team.name} box score</h2>
                <div className="table-scroll"><table>
                  <thead><tr><th>Player</th>{box.labels.map((label, i) => <th key={i}>{label}</th>)}</tr></thead>
                  <tbody>{box.players.map((player, index) => <tr key={player.id || index}><th scope="row">{player.id ? <Link className="table-link" href={`/players/${player.id}`}>{player.name}</Link> : player.name}</th>{player.values.map((value, i) => <td key={i}>{value}</td>)}</tr>)}</tbody>
                </table></div>
              </section>
            ))}
            <div className="detail-venue"><MapPin size={17} /> {game.venue}</div>
          </div>
        </>
      )}
    </div>
  );
}
