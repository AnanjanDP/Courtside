import Link from "next/link";
import { ArrowUpRight, Clock3 } from "lucide-react";
import type { NbaGame } from "@/lib/nba/types";
import { TeamLogo } from "@/components/nba/team-logo";

export function FixtureList({ games }: { games: NbaGame[] }) {
  if (!games.length) return <div className="empty-panel">No upcoming fixtures for this date.</div>;
  return (
    <div className="fixture-list">
      {games.map((game) => (
        <Link className="fixture-item" href={`/games/${game.id}`} key={game.id}>
          <div className="fixture-time"><Clock3 size={14} aria-hidden="true" /> {game.time} ET <ArrowUpRight className="fixture-arrow" size={15} aria-hidden="true" /></div>
          <div className="fixture-matchup">
            <span className="fixture-team"><TeamLogo team={game.away} size={34} /> {game.away.abbreviation}</span>
            <span className="fixture-at">@</span>
            <span className="fixture-team"><TeamLogo team={game.home} size={34} /> {game.home.abbreviation}</span>
          </div>
        </Link>
      ))}
    </div>
  );
}
