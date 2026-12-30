"use client";

import { useState } from "react";
import Link from "next/link";
import { TeamLogo } from "@/components/nba/team-logo";
import { FeedLoading, FeedNotice } from "@/components/nba/feed-state";
import { useNbaResource } from "@/components/nba/use-nba-resource";
import type { NbaTeam, Player, PlayerStats, Stat } from "@/lib/nba/types";

const teamMetrics = ["gamesPlayed", "avgPoints", "avgRebounds", "avgAssists", "fieldGoalPct", "threePointPct", "freeThrowPct", "avgTurnovers"];
const playerMetrics = ["gamesPlayed", "avgMinutes", "avgPoints", "avgRebounds", "avgAssists", "avgSteals", "avgBlocks", "fieldGoalPct", "threePointPct", "freeThrowPct"];

function StatTiles({ stats, names }: { stats: Stat[]; names: string[] }) {
  const selected = names.map((name) => stats.find((stat) => stat.name === name)).filter((stat): stat is Stat => Boolean(stat));
  if (!selected.length) return <p className="calc-description">No statistics are available for this selection.</p>;
  return <div className="stat-tiles">{selected.map((stat) => (
    <div className="stat-tile" key={stat.name}><span>{stat.label}</span><strong>{stat.value}</strong></div>
  ))}</div>;
}

export function StatisticsView() {
  const teams = useNbaResource<NbaTeam[]>("teams");
  const [teamId, setTeamId] = useState("");
  const [playerId, setPlayerId] = useState("");
  const team = teams.response?.data.find((item) => item.id === teamId) ?? teams.response?.data[0];
  const stats = useNbaResource<Stat[]>(team ? "team-stats" : null, { team: team?.id ?? "" });
  const roster = useNbaResource<Player[]>(team ? "roster" : null, { team: team?.id ?? "" });
  const player = roster.response?.data.find((item) => item.id === playerId) ?? roster.response?.data[0];
  const playerStats = useNbaResource<PlayerStats>(player ? "player-stats" : null, { player: player?.id ?? "" });
  return (
    <div className="page-container dashboard">
      <div className="dashboard-heading"><div>
        <div className="section-eyebrow"><span className="eyebrow-line" /> NBA · STATISTICS</div>
        <h1>Team & player stats</h1><p>Explore season performance across NBA teams and rosters.</p>
      </div></div>
      <div className="demo-notice"><span className="demo-notice-dot" /> ESPN public feed</div>
      <Link href="/analytics" className="all-scores-link">Compare teams →</Link>
      {teams.loading && <FeedLoading />}
      <FeedNotice error={teams.error} stale={teams.response?.stale} retry={teams.retry} />
      {team && (
        <div className="statistics-layout">
          <div className="stats-selectors">
            <div className="calc-field"><label htmlFor="team-select">Team</label>
              <select id="team-select" value={team.id} onChange={(event) => { setTeamId(event.target.value); setPlayerId(""); }}>
                {teams.response?.data.map((item) => <option key={item.id} value={item.id}>{item.city} {item.name}</option>)}
              </select>
            </div>
            <div className="calc-field"><label htmlFor="player-select">Player</label>
              <select id="player-select" value={player?.id ?? ""} onChange={(event) => setPlayerId(event.target.value)} disabled={!player}>
                {!player && <option value="">Loading roster</option>}
                {roster.response?.data.map((item) => <option key={item.id} value={item.id}>{item.name}</option>)}
              </select>
            </div>
          </div>
          <section className="quarter-panel">
            <div className="stats-heading"><TeamLogo team={team} size={45} /><div><div className="section-eyebrow">TEAM</div><h2>{team.city} {team.name}</h2></div></div>
            {stats.loading && <FeedLoading />}
            <FeedNotice error={stats.error} stale={stats.response?.stale} retry={stats.retry} />
            {stats.response && <StatTiles stats={stats.response.data} names={teamMetrics} />}
          </section>
          <section className="quarter-panel">
            <div className="section-eyebrow">PLAYER</div><h2>{player?.name ?? "Player statistics"}</h2>
            <FeedNotice error={roster.error} stale={roster.response?.stale} retry={roster.retry} />
            {playerStats.loading && <FeedLoading />}
            <FeedNotice error={playerStats.error} stale={playerStats.response?.stale} retry={playerStats.retry} />
            {playerStats.response && <><p className="stats-season">{playerStats.response.data.season}</p><StatTiles stats={playerStats.response.data.stats} names={playerMetrics} /></>}
            {player && <Link className="all-scores-link" href={`/players/${player.id}`}>View player profile & game log →</Link>}
          </section>
        </div>
      )}
    </div>
  );
}
