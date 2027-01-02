"use client";

import Link from "next/link";
import { ArrowLeft, MapPin } from "lucide-react";
import { GameCard } from "@/components/nba/game-card";
import { FeedLoading, FeedNotice } from "@/components/nba/feed-state";
import { useNbaResource } from "@/components/nba/use-nba-resource";
import { formatDate, type GameDetail } from "@/lib/nba/types";
import { ShotChart } from "@/components/nba/shot-chart";
import { GameTeamStatsView } from "@/components/nba/game-team-stats";
import { TabGroup } from "@/components/ui/tab-group";
import type { BoxTeam, NbaInjury, NbaTeam, TeamInjuries } from "@/lib/nba/types";

function TeamBoxScore({ team, box, injuries, injuryError, injuryStale, retryInjuries }: {
  team: NbaTeam; box?: BoxTeam; injuries?: NbaInjury[]; injuryError?: string; injuryStale?: boolean; retryInjuries: () => void;
}) {
  return <section className="quarter-panel">
    <h2>{team.city} {team.name} box score</h2>
    <div className="box-injuries"><h3>Current injury report{injuryStale ? " · last available" : ""}</h3>
      {injuryError && <FeedNotice error="Current injury reports are unavailable." retry={retryInjuries} />}
      {!injuries && !injuryError && <p className="calc-description">Loading injury report…</p>}
      {injuries && (injuries.length ? <ul>{injuries.map((injury) => <li key={injury.id}>
        <div><strong>{injury.player}</strong> <span className="injury-status">{injury.status}</span></div>
        <span>{injury.reason || injury.comment || "Reason not listed"}</span>
        {injury.reason && injury.comment && <details><summary>Report details</summary><p>{injury.comment}</p></details>}
      </li>)}</ul> : <p className="calc-description">No current injuries reported.</p>)}
    </div>
    {!box?.players.length ? <p className="calc-description">Box score data is not available for this team yet.</p> :
      <div className="table-scroll"><table>
        <thead><tr><th>Player</th>{box.labels.map((label, i) => <th key={i}>{label}</th>)}</tr></thead>
        <tbody>{box.players.map((player, index) => <tr key={player.id || index}><th scope="row">{player.id ? <Link className="table-link" href={`/players/${player.id}`}>{player.name}</Link> : player.name}</th>{player.values.map((value, i) => <td key={i}>{value}</td>)}</tr>)}</tbody>
      </table></div>}
  </section>;
}

export function GameDetailView({ id }: { id: string }) {
  const feed = useNbaResource<GameDetail>("game", { id }, 60_000);
  const injuryFeed = useNbaResource<TeamInjuries[]>("injuries", {}, 300_000);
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
          <Link className="all-scores-link" href="/odds">Explore NBA odds →</Link>
          <div className="detail-content">
            <GameCard game={game} featured={game.status === "live"} showDetails={false} />
            {feed.response && <TabGroup key={id} label="Game statistics" items={[
              ...[game.away, game.home].map((team) => ({ id: `team-${team.id}`, label: team.name,
                content: <TeamBoxScore team={team} box={feed.response?.data.box.find((box) => box.team.id === team.id)}
                  injuries={injuryFeed.response?.data.find((item) => item.teamId === team.id)?.injuries ?? (injuryFeed.response ? [] : undefined)}
                  injuryError={injuryFeed.error} injuryStale={injuryFeed.response?.stale} retryInjuries={injuryFeed.retry} /> })),
              { id: "stats", label: "Stats", content: <div className="tab-panel-stack">
              <GameTeamStatsView away={game.away} home={game.home} stats={feed.response.data.teamStats ?? []} />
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
              </div> },
              { id: "shot-chart", label: "Shot chart", content: <ShotChart shots={feed.response.data.shots} box={feed.response.data.box} /> },
            ]} />}
            <div className="detail-venue"><MapPin size={17} /> {game.venue}</div>
          </div>
        </>
      )}
    </div>
  );
}
