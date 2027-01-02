"use client";

import { useState } from "react";
import Link from "next/link";
import { ArrowLeft, ArrowUpRight } from "lucide-react";
import { FeedLoading, FeedNotice } from "@/components/nba/feed-state";
import { TeamLogo } from "@/components/nba/team-logo";
import { useNbaResource } from "@/components/nba/use-nba-resource";
import { TabGroup } from "@/components/ui/tab-group";
import { formatDate, type Conference, type NbaGame, type NbaTeam, type Stat } from "@/lib/nba/types";

const metrics = [["avgPoints", "Points / game"], ["avgRebounds", "Rebounds / game"], ["avgAssists", "Assists / game"],
  ["fieldGoalPct", "Field goal %"], ["threePointPct", "Three-point %"], ["freeThrowPct", "Free throw %"]] as const;

function TeamGameRow({ game, teamId }: { game: NbaGame; teamId: string }) {
  const home = game.home.id === teamId;
  const opponent = home ? game.away : game.home;
  const ownScore = home ? game.homeScore : game.awayScore;
  const opposingScore = home ? game.awayScore : game.homeScore;
  const result = game.status === "final" && ownScore !== null && opposingScore !== null
    ? `${ownScore > opposingScore ? "W" : "L"} ${ownScore}–${opposingScore}`
    : game.status === "live" ? `Live · ${ownScore ?? "—"}–${opposingScore ?? "—"}` : `${game.time} ET`;
  return <Link className="team-game-row" href={`/games/${game.id}`}>
    <span className="team-game-date">{game.date ? formatDate(game.date, { month: "short", day: "numeric" }) : "TBD"}</span>
    <span className="team-game-opponent"><TeamLogo team={opponent} size={30} /> {home ? "vs" : "@"} {opponent.city} {opponent.name}</span>
    <strong>{result}</strong><ArrowUpRight size={15} aria-hidden="true" />
  </Link>;
}

export function TeamDetailView({ id }: { id: string }) {
  const standings = useNbaResource<Conference[]>("standings", {}, 300_000);
  const schedule = useNbaResource<NbaGame[]>("team-schedule", { team: id }, 120_000);
  const stats = useNbaResource<Stat[]>("team-stats", { team: id });
  const teams = useNbaResource<NbaTeam[]>("teams");
  const [limit, setLimit] = useState(10);
  const conference = standings.response?.data.find((item) => item.entries.some((entry) => entry.team.id === id));
  const entry = conference?.entries.find((item) => item.team.id === id);
  const team = entry?.team ?? teams.response?.data.find((item) => item.id === id);
  const games = (schedule.response?.data ?? []).filter((game) => game.home.id === id || game.away.id === id);
  const history = games.filter((game) => game.status === "final").reverse();
  const upcoming = games.filter((game) => game.status === "live" || game.status === "upcoming");

  return <div className="page-container dashboard analytics-page">
    <Link href="/standings" className="back-link"><ArrowLeft size={16} /> Standings</Link>
    {standings.loading && !team && <FeedLoading />}
    <FeedNotice error={standings.error} stale={standings.response?.stale} retry={standings.retry} />
    <div className="dashboard-heading"><div>
      <div className="section-eyebrow"><span className="eyebrow-line" /> NBA · TEAM PROFILE</div>
      <h1>{team ? `${team.city} ${team.name}` : "Team profile"}</h1>
      <p>{entry && conference ? `${conference.name} · ${entry.wins ?? "—"} wins · ${entry.losses ?? "—"} losses${entry.seed ? ` · Seed ${entry.seed}` : ""}` : "Team statistics and season schedule"}</p>
    </div>{team && <TeamLogo team={team} size={76} />}</div>
    <div className="demo-notice"><span className="demo-notice-dot" /> ESPN public feed</div>
    <TabGroup key={id} label="Team profile sections" items={[
      { id: "stats", label: "Stats", content: <section className="quarter-panel"><div className="section-eyebrow">SEASON STATS</div><h2>Team performance</h2>
      {stats.loading && <FeedLoading />}<FeedNotice error={stats.error} stale={stats.response?.stale} retry={stats.retry} />
      {stats.response && <div className="stat-tiles">{metrics.map(([key, label]) => <div className="stat-tile" key={key}>
        <span>{label}</span><strong>{stats.response?.data.find((stat) => stat.name === key)?.value ?? "—"}</strong>
      </div>)}</div>}
    </section> },
      { id: "upcoming", label: "Upcoming games", content: <section className="quarter-panel"><div className="section-eyebrow">FIXTURES</div><h2>Live & upcoming games</h2>
      {schedule.loading && <FeedLoading />}<FeedNotice error={schedule.error} stale={schedule.response?.stale} retry={schedule.retry} />
      {schedule.response && (upcoming.length ? <div className="team-game-list">{upcoming.map((game) => <TeamGameRow key={game.id} game={game} teamId={id} />)}</div> : <p className="calc-description">No upcoming games in the available schedule.</p>)}
    </section> },
      { id: "history", label: "Game history", content: <section className="quarter-panel"><div className="section-eyebrow">HISTORY</div><h2>Recent results</h2>
      {schedule.loading && <FeedLoading />}
      <FeedNotice error={schedule.error} stale={schedule.response?.stale} retry={schedule.retry} />
      {schedule.response && (history.length ? <div className="team-game-list">{history.slice(0, limit).map((game) => <TeamGameRow key={game.id} game={game} teamId={id} />)}</div> : <p className="calc-description">No completed games in the available schedule.</p>)}
      {limit < history.length && <button className="analytics-button" type="button" onClick={() => setLimit((value) => value + 15)}>Show more results</button>}
    </section> },
    ]} />
  </div>;
}
