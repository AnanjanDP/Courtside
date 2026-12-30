import type { NbaGame } from "@/lib/nba/types";

export function GameStatusBadge({ game }: { game: NbaGame }) {
  if (game.status === "live") {
    return <span className="game-status status-live"><span className="live-dot" /> Live</span>;
  }
  return <span className={`game-status status-${game.status}`}>{game.status === "final" ? "Final" : game.status === "upcoming" ? "Scheduled" : game.statusDetail}</span>;
}
