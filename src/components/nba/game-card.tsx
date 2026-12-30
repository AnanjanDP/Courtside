import Link from "next/link";
import { ArrowUpRight, MapPin } from "lucide-react";
import { type Game, type Team, teamScore } from "@/lib/nba/mock-data";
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

function ScoreRow({ team, quarters, leading }: { team: Team; quarters?: number[]; leading: boolean }) {
  const score = teamScore(quarters);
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

export function GameCard({ game, featured = false, showDetails = true }: { game: Game; featured?: boolean; showDetails?: boolean }) {
  const awayScore = teamScore(game.awayQuarters);
  const homeScore = teamScore(game.homeQuarters);
  return (
    <article className={`score-card ${featured ? "score-card-featured" : ""}`}>
      {featured && <CourtLines />}
      <div className="score-card-content">
        <div className="score-card-header">
          <div className="status-group">
            <GameStatusBadge game={game} />
            <span className="game-clock">{game.status === "live" ? `Q${game.period} · ${game.clock}` : game.status === "final" ? (game.homeQuarters?.length === 5 ? "OT" : "Full time") : `${game.time} ET`}</span>
          </div>
          <span className="venue"><MapPin size={14} aria-hidden="true" /> {game.venue}</span>
        </div>
        <div className="score-rows">
          <ScoreRow team={game.away} quarters={game.awayQuarters} leading={awayScore !== undefined && homeScore !== undefined && awayScore > homeScore} />
          <ScoreRow team={game.home} quarters={game.homeQuarters} leading={awayScore !== undefined && homeScore !== undefined && homeScore > awayScore} />
        </div>
        <div className="score-card-footer">
          <span>Regular season</span>
          {showDetails && <Link href={`/games/${game.id}`}>Game details <ArrowUpRight size={15} aria-hidden="true" /></Link>}
        </div>
      </div>
    </article>
  );
}
