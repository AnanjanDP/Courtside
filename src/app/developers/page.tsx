import type { Metadata } from "next";
import Link from "next/link";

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
      <section className="quarter-panel">
        <div className="section-eyebrow">CONNECTIONS</div><h2>Run the server</h2>
        <p className="calc-description">The standalone TypeScript server supports local stdio and Streamable HTTP. Build it from the repository’s mcp-server directory.</p>
        <pre className="developer-code"><code>npm install{"\n"}npm run build{"\n"}npm run http</code></pre>
        <p className="stats-season">The HTTP endpoint defaults to http://127.0.0.1:3100/mcp and reads data from the Courtside API.</p>
        <Link href="https://github.com/AnanjanDP/Courtside/blob/main/mcp-server/README.md" className="all-scores-link">Setup and client examples →</Link>
      </section>
    </div>
  );
}
