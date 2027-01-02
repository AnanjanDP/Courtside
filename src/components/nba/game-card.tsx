import Link from "next/link";
import { ArrowUpRight, MapPin } from "lucide-react";
import type { NbaGame, NbaTeam } from "@/lib/nba/types";
import { TeamLogo } from "@/components/nba/team-logo";
import { GameStatusBadge } from "@/components/nba/game-status";

function CourtLines() {
  return (
    <svg className="score-court-lines" viewBox="0 0 380 300" fill="none" aria-hidden="true">
      <g stroke="currentColor" strokeWidth="1.3" transform="translate(85 -20) rotate(24 130 130)">
        <rect x="0" y="0" width="250" height="300" rx="4" />
        <path d="M0 150H250 M75 0V70H175V0 M75 300V230H175V300 M0 30C0 150 250 150 250 30 M0 270C0 150 250 150 250 270" />
        <circle cx="125" cy="150" r="35" />
        <circle cx="125" cy="70" r="36" />
        <circle cx="125" cy="230" r="36" />
      </g>
    </svg>
  );
}

function ScoreRow({ team, score, leading }: { team: NbaTeam; score: number | null; leading: boolean }) {
  return (
    <div className={`score-row ${leading ? "is-leading" : ""}`}>
      <span className="logo-tile"><TeamLogo team={team} size={48} /></span>
      <div className="score-team">
        <span className="team-name">{team.city} {team.name}</span>
        <span className="team-record">{team.abbreviation} <span>·</span> {team.record}</span>
      </div>
      <span className="team-score">{score ?? "—"}</span>
    </div>
  );
}

export function GameCard({ game, featured = false, showDetails = true }: { game: NbaGame; featured?: boolean; showDetails?: boolean }) {
  const { awayScore, homeScore } = game;
  const content = (
      <div className="score-card-content">
        <div className="score-card-header">
          <div className="status-group">
            <GameStatusBadge game={game} />
            <span className="game-clock">{game.status === "live" ? `${game.period > 4 ? `OT${game.period - 4}` : `Q${game.period}`} · ${game.clock}` : game.status === "final" ? (game.homeQuarters.length > 4 ? "OT" : "Full time") : game.status === "other" ? game.statusDetail : `${game.time} ET`}</span>
          </div>
          <span className="venue"><MapPin size={14} aria-hidden="true" /> {game.venue}</span>
        </div>
        <div className="score-rows">
          <ScoreRow team={game.away} score={awayScore} leading={awayScore !== null && homeScore !== null && awayScore > homeScore} />
          <ScoreRow team={game.home} score={homeScore} leading={awayScore !== null && homeScore !== null && homeScore > awayScore} />
        </div>
        <div className="score-card-footer">
          <span>Regular season</span>
          {showDetails && <span className="score-card-action">Game details <ArrowUpRight size={15} aria-hidden="true" /></span>}
        </div>
      </div>
  );
  return (
    <article className={`score-card ${featured ? "score-card-featured" : ""}`}>
      {featured && <CourtLines />}
      {showDetails ? <Link className="score-card-link" href={`/games/${game.id}`} aria-label={`${game.away.city} ${game.away.name} at ${game.home.city} ${game.home.name}, game details`}>{content}</Link> : content}
    </article>
  );
}
