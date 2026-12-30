import type { Metadata } from "next";

export const metadata: Metadata = { title: "Developer tools" };

const tools = [
  ["search_players", "Find NBA players by name and retrieve their ESPN IDs."],
  ["get_live_scores", "Live NBA scores for today."],
  ["get_game_schedule", "Fixtures and results by date."],
  ["get_game_details", "Game scores, box scores and optional shot locations."],
  ["get_standings", "Conference standings."],
  ["get_player_stats", "Player profiles, averages and recent logs."],
  ["get_team_stats", "Team season statistics."],
  ["get_odds", "Available moneyline, spread and total prices."],
];

export default function DevelopersPage() {
  return (
    <div className="page-container dashboard analytics-page">
      <div className="dashboard-heading"><div>
        <div className="section-eyebrow"><span className="eyebrow-line" /> COURTSIDE · DEVELOPERS</div>
        <h1>MCP server</h1><p>Connect compatible AI applications to Courtside’s NBA data.</p>
      </div></div>
      <section className="quarter-panel">
        <div className="section-eyebrow">TOOL CATALOG</div><h2>Available tools</h2>
        <div className="table-scroll"><table>
          <thead><tr><th>Tool</th><th>Purpose</th></tr></thead>
          <tbody>{tools.map(([name, description]) => <tr key={name}><th scope="row"><code>{name}</code></th><td>{description}</td></tr>)}</tbody>
        </table></div>
      </section>
    </div>
  );
}
