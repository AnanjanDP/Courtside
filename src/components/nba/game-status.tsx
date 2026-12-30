import type { Game } from "@/lib/nba/mock-data";

export function GameStatusBadge({ game }: { game: Game }) {
  if (game.status === "live") {
    return <span className="game-status status-live"><span className="live-dot" /> Live</span>;
  }
  return <span className={`game-status status-${game.status}`}>{game.status === "final" ? "Final" : "Scheduled"}</span>;
}
