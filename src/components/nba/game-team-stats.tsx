import { TeamLogo } from "@/components/nba/team-logo";
import type { GameTeamStats, NbaTeam } from "@/lib/nba/types";

const groups = [
  [
    ["fieldGoalsMade-fieldGoalsAttempted", "Field goals"], ["fieldGoalPct", "Field goal %"],
    ["threePointFieldGoalsMade-threePointFieldGoalsAttempted", "3-pointers"], ["threePointFieldGoalPct", "3-point %"],
    ["freeThrowsMade-freeThrowsAttempted", "Free throws"], ["freeThrowPct", "Free throw %"],
  ],
  [["totalRebounds", "Total rebounds"], ["offensiveRebounds", "Offensive rebounds"], ["defensiveRebounds", "Defensive rebounds"]],
  [["assists", "Assists"], ["blocks", "Blocks"], ["steals", "Steals"], ["totalTurnovers", "Turnovers"],
    ["pointsOffTurnovers", "Points off turnovers"], ["fastBreakPoints", "Fast break points"], ["pointsInPaint", "Points in the paint"],
    ["pointsPerPossession", "Points per possession"], ["fouls", "Personal fouls"], ["largestLead", "Largest lead"]],
] as const;

const shootingPairs: Record<string, string> = {
  fieldGoalPct: "fieldGoalsMade-fieldGoalsAttempted",
  threePointFieldGoalPct: "threePointFieldGoalsMade-threePointFieldGoalsAttempted",
  freeThrowPct: "freeThrowsMade-freeThrowsAttempted",
};

function valueFor(name: string, own?: GameTeamStats, opponent?: GameTeamStats) {
  // ESPN reports points conceded off turnovers for each team.
  if (name === "pointsOffTurnovers") return opponent?.stats.find((stat) => stat.name === "turnoverPoints")?.value;
  if (name === "totalTurnovers") return own?.stats.find((stat) => stat.name === name)?.value
    ?? own?.stats.find((stat) => stat.name === "turnovers")?.value;
  if (Object.values(shootingPairs).includes(name)) return own?.stats.find((stat) => stat.name === name)?.value.replace(/^(\d+)\s*[-/]\s*(\d+)$/, "$1/$2");
  const pair = shootingPairs[name];
  if (pair) {
    const madeAttempted = own?.stats.find((stat) => stat.name === pair)?.value;
    const match = madeAttempted?.match(/^(\d+)\s*[-/]\s*(\d+)$/);
    if (match && Number(match[2]) > 0) return (100 * Number(match[1]) / Number(match[2])).toFixed(1);
  }
  return own?.stats.find((stat) => stat.name === name)?.value;
}

export function GameTeamStatsView({ away, home, stats }: { away: NbaTeam; home: NbaTeam; stats: GameTeamStats[] }) {
  const left = stats.find((item) => item.teamId === away.id);
  const right = stats.find((item) => item.teamId === home.id);
  return <section className="quarter-panel game-team-stats"><div className="section-eyebrow">GAME COMPARISON</div><h2>Team stats</h2>
    {!left && !right ? <p className="calc-description">Team statistics are not available for this game yet.</p> : <div className="table-scroll"><table>
      <thead><tr><th scope="col"><span><TeamLogo team={away} size={32} /> {away.abbreviation}</span></th>
        <th scope="col">Statistic</th><th scope="col"><span>{home.abbreviation} <TeamLogo team={home} size={32} /></span></th></tr></thead>
      <tbody>{groups.map((group, index) => <StatGroup key={index} group={group} left={left} right={right} />)}</tbody>
    </table></div>}
  </section>;
}

function StatGroup({ group, left, right }: { group: readonly (readonly [string, string])[]; left?: GameTeamStats; right?: GameTeamStats }) {
  return group.map(([name, label], index) => {
    const a = valueFor(name, left, right), b = valueFor(name, right, left);
    if (a == null && b == null) return null;
    return <tr key={name} className={index === 0 ? "stat-group-start" : undefined}>
      <td>{a ?? "—"}</td><th scope="row">{label}</th><td>{b ?? "—"}</td>
    </tr>;
  });
}
