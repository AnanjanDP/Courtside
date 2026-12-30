"use client";

import Link from "next/link";
import { useState } from "react";
import { FeedLoading, FeedNotice } from "@/components/nba/feed-state";
import { TeamLogo } from "@/components/nba/team-logo";
import { useNbaResource } from "@/components/nba/use-nba-resource";
import type { NbaTeam, Stat } from "@/lib/nba/types";

const metrics = [
  ["avgPoints", "Points / game"], ["avgRebounds", "Rebounds / game"], ["avgAssists", "Assists / game"],
  ["fieldGoalPct", "Field goal %"], ["threePointPct", "Three-point %"], ["freeThrowPct", "Free throw %"],
  ["avgTurnovers", "Turnovers / game"],
] as const;

function numeric(stat?: Stat) {
  if (!stat || !stat.value.trim()) return null;
  const value = Number(stat.value.replace("%", ""));
  return Number.isFinite(value) && value >= 0 ? value : null;
}

export function TeamComparisonView() {
  const teams = useNbaResource<NbaTeam[]>("teams");
  const [leftId, setLeftId] = useState("");
  const [rightId, setRightId] = useState("");
  const list = teams.response?.data ?? [];
  const left = list.find((team) => team.id === leftId) ?? list[0];
  const right = list.find((team) => team.id === rightId) ?? list.find((team) => team.id !== left?.id);
  const a = useNbaResource<Stat[]>(left ? "team-stats" : null, { team: left?.id ?? "" });
  const b = useNbaResource<Stat[]>(right ? "team-stats" : null, { team: right?.id ?? "" });
  return (
    <div className="page-container dashboard analytics-page">
      <div className="dashboard-heading"><div><div className="section-eyebrow"><span className="eyebrow-line" /> NBA · ANALYTICS</div>
        <h1>Team comparison</h1><p>Compare NBA teams across season production and shooting efficiency.</p>
      </div></div>
      <div className="demo-notice"><span className="demo-notice-dot" /> ESPN public feed</div>
      {teams.loading && <FeedLoading />}
      <FeedNotice error={teams.error} stale={teams.response?.stale} retry={teams.retry} />
      {left && right && <>
        <div className="comparison-selectors">
          {[{ team: left, id: "compare-a", change: setLeftId }, { team: right, id: "compare-b", change: setRightId }].map(({ team, id, change }) =>
            <div className="quarter-panel comparison-team" key={id}>
              <TeamLogo team={team} size={52} />
              <div className="calc-field"><label htmlFor={id}>{id === "compare-a" ? "First team" : "Second team"}</label>
                <select id={id} value={team.id} onChange={(event) => {
                  if (id === "compare-a" && event.target.value === right.id) setRightId(left.id);
                  if (id === "compare-b" && event.target.value === left.id) setLeftId(right.id);
                  change(event.target.value);
                }}>{list.map((item) => <option key={item.id} value={item.id}>{item.city} {item.name}</option>)}</select>
              </div>
            </div>)}
        </div>
        <section className="quarter-panel">
          <div className="section-eyebrow">SEASON METRICS</div><h2>Head-to-head</h2>
          {a.loading || b.loading ? <FeedLoading /> : null}
          <FeedNotice error={a.error} stale={a.response?.stale} retry={a.retry} />
          <FeedNotice error={b.error} stale={b.response?.stale} retry={b.retry} />
          {a.response && b.response && <div className="comparison-metrics">
            {metrics.map(([key, label]) => {
              const first = a.response?.data.find((stat) => stat.name === key);
              const second = b.response?.data.find((stat) => stat.name === key);
              const x = numeric(first), y = numeric(second), max = Math.max(x ?? 0, y ?? 0, 1);
              return <div className="comparison-metric" key={key}>
                <h3>{label}</h3>
                <div className="comparison-values"><span>{left.abbreviation} <strong>{first?.value ?? "—"}</strong></span>
                  <span>{right.abbreviation} <strong>{second?.value ?? "—"}</strong></span></div>
                <div className="comparison-bars" aria-hidden="true"><i style={{ width: `${(x ?? 0) / max * 100}%` }} /><i style={{ width: `${(y ?? 0) / max * 100}%` }} /></div>
              </div>;
            })}
          </div>}
        </section>
      </>}
      <Link className="all-scores-link" href="/statistics">Explore player profiles →</Link>
    </div>
  );
}
