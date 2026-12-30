import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowLeft, MapPin } from "lucide-react";
import { GameCard } from "@/components/nba/game-card";
import { formatDate, games, teamScore } from "@/lib/nba/mock-data";

export function generateStaticParams() {
  return games.map(({ id }) => ({ id }));
}

export default async function GamePage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const game = games.find((item) => item.id === id);
  if (!game) notFound();
  const quarters = Math.max(game.awayQuarters?.length ?? 0, game.homeQuarters?.length ?? 0);
  return (
    <div className="page-container dashboard game-detail">
      <Link href="/scores" className="back-link"><ArrowLeft size={16} /> Scores & schedule</Link>
      <div className="dashboard-heading">
        <div>
          <div className="section-eyebrow"><span className="eyebrow-line" /> NBA · GAME DETAILS</div>
          <h1>{game.away.abbreviation} at {game.home.abbreviation}</h1>
          <p>{formatDate(game.date, { weekday: "long", month: "long", day: "numeric", year: "numeric" })} · {game.time} ET</p>
        </div>
      </div>
      <div className="demo-notice"><span className="demo-notice-dot" /> Demo feed · Simulated game</div>
      <div className="detail-content">
        <GameCard game={game} featured={game.status === "live"} showDetails={false} />
        {quarters > 0 && (
          <section className="quarter-panel">
            <h2>Scoring by period</h2>
            <div className="table-scroll">
              <table>
                <thead><tr><th>Team</th>{Array.from({ length: quarters }, (_, i) => <th key={i}>{i < 4 ? `Q${i + 1}` : "OT"}</th>)}<th>Total</th></tr></thead>
                <tbody>
                  {[{ team: game.away, scores: game.awayQuarters }, { team: game.home, scores: game.homeQuarters }].map(({ team, scores }) => (
                    <tr key={team.id}><th scope="row">{team.abbreviation}</th>{Array.from({ length: quarters }, (_, i) => <td key={i}>{scores?.[i] ?? "—"}</td>)}<td><strong>{teamScore(scores)}</strong></td></tr>
                  ))}
                </tbody>
              </table>
            </div>
          </section>
        )}
        <div className="detail-venue"><MapPin size={17} /> {game.venue} · Regular season</div>
      </div>
    </div>
  );
}
