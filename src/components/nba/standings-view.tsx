"use client";

import Link from "next/link";
import { TeamLogo } from "@/components/nba/team-logo";
import { FeedLoading, FeedNotice } from "@/components/nba/feed-state";
import { useNbaResource } from "@/components/nba/use-nba-resource";
import { TabGroup } from "@/components/ui/tab-group";
import type { Conference } from "@/lib/nba/types";

function ConferenceTable({ conference }: { conference: Conference }) {
  return <section className="quarter-panel standings-panel">
    <h2>{conference.name}</h2>
    <div className="table-scroll"><table>
      <thead><tr><th>Team</th><th>W</th><th>L</th><th>PCT</th><th>GB</th><th>Streak</th></tr></thead>
      <tbody>{conference.entries.map((entry, index) => (
        <tr key={entry.team.id}>
          <th scope="row"><Link className="standing-team standing-team-link" href={`/teams/${entry.team.id}`}><span className="standing-rank">{entry.seed ?? index + 1}</span><TeamLogo team={entry.team} size={30} /> {entry.team.city} {entry.team.name}</Link></th>
          <td>{entry.wins ?? "—"}</td><td>{entry.losses ?? "—"}</td><td>{entry.winPercent === null ? "—" : entry.winPercent.toFixed(3)}</td><td>{entry.gamesBehind}</td><td>{entry.streak}</td>
        </tr>
      ))}</tbody>
    </table></div>
  </section>;
}

export function StandingsView() {
  const feed = useNbaResource<Conference[]>("standings", {}, 300_000);
  const conferences = [...(feed.response?.data ?? [])].sort((a, b) => {
    const order = (name: string) => /east/i.test(name) ? 0 : /west/i.test(name) ? 1 : 2;
    return order(a.name) - order(b.name);
  });
  return (
    <div className="page-container dashboard">
      <div className="dashboard-heading"><div>
        <div className="section-eyebrow"><span className="eyebrow-line" /> NBA · LEAGUE TABLE</div>
        <h1>Standings</h1><p>Conference rankings and current team records.</p>
      </div></div>
      <div className="demo-notice"><span className="demo-notice-dot" /> ESPN public feed</div>
      {feed.loading && <FeedLoading />}
      <FeedNotice error={feed.error} stale={feed.response?.stale} retry={feed.retry} />
      {conferences.length > 0 && <TabGroup label="Conference standings" items={conferences.map((conference, index) => ({
        id: `conference-${index}`, label: conference.name, content: <ConferenceTable conference={conference} />,
      }))} />}
      {feed.response && !conferences.length && <div className="empty-panel">No conference standings are available right now.</div>}
    </div>
  );
}
