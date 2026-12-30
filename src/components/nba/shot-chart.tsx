"use client";

import { useState } from "react";
import type { BoxTeam, Shot } from "@/lib/nba/types";

export function ShotChart({ shots, box }: { shots: Shot[]; box: BoxTeam[] }) {
  const [selection, setSelection] = useState("all");
  const visible = shots.filter((shot) => shot.y <= 41.75 && (selection === "all"
    || selection === `team:${shot.teamId}` || selection === `player:${shot.playerId}`));
  const made = visible.filter((shot) => shot.made).length;
  return (
    <section className="quarter-panel shot-panel">
      <div className="section-eyebrow">SHOT LOCATION</div><h2>Shot chart</h2>
      {!shots.length ? <p className="calc-description">Shot locations are unavailable for this game.</p> : <>
        <div className="calc-field"><label htmlFor="shot-select">Show attempts</label>
          <select id="shot-select" value={selection} onChange={(event) => setSelection(event.target.value)}>
            <option value="all">All players</option>
            {box.map((group) => <optgroup key={group.team.id} label={group.team.name}>
              <option value={`team:${group.team.id}`}>Entire team</option>
              {group.players.filter((player) => player.id).map((player) => <option key={player.id} value={`player:${player.id}`}>{player.name}</option>)}
            </optgroup>)}
          </select>
        </div>
        <p className="stats-season">{made} / {visible.length} plotted field goals · {visible.length ? (100 * made / visible.length).toFixed(1) : "—"}%</p>
        <svg className="shot-court" viewBox="-1 -6.25 52 49" role="img" aria-label="Half court shot locations. Green circles are made shots, red crosses are misses.">
          <g className="court-markings">
            <rect x="0" y="-5.25" width="50" height="47" />
            <path d="M17 -5.25 V13.75 H33 V-5.25 M3 -5.25 V8.95 A23.75 23.75 0 0 0 47 8.95 V-5.25" />
            <circle cx="25" cy="13.75" r="6" />
            <path d="M19 41.75 A6 6 0 0 1 31 41.75 M22 -1.25 H28" />
            <circle cx="25" cy="0" r=".75" />
          </g>
          {visible.map((shot, index) => <g key={shot.id || index} className={shot.made ? "shot-made" : "shot-missed"}>
            <title>{shot.description}</title>
            {shot.made ? <circle cx={shot.x} cy={shot.y} r=".55" /> :
              <path d={`M${shot.x - .5} ${shot.y - .5} l1 1 m-1 0 l1 -1`} />}
          </g>)}
        </svg>
        <div className="shot-legend"><span><i className="made-key" /> Made</span><span><i className="missed-key" /> Missed</span></div>
        <p className="stats-season">Locations are provided by ESPN and normalized to one basket. Attempts without valid coordinates and shots beyond half court are excluded.</p>
      </>}
    </section>
  );
}
