"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { ArrowRight, CalendarDays, ChevronLeft, ChevronRight, Radio, Trophy } from "lucide-react";
import { defaultDate, demoDates, formatDate, games, type GameStatus } from "@/lib/nba/mock-data";
import { GameCard } from "@/components/nba/game-card";
import { FixtureList } from "@/components/nba/fixture-list";

type Filter = "all" | GameStatus;

function DatePicker({ date, onChange }: { date: string; onChange: (date: string) => void }) {
  const index = demoDates.findIndex((item) => item === date);
  return (
    <div className="date-picker" aria-label="Choose scoreboard date">
      <button type="button" aria-label="Previous date" disabled={index === 0} onClick={() => onChange(demoDates[index - 1])}><ChevronLeft size={18} /></button>
      <div className="date-select">
        <CalendarDays size={17} aria-hidden="true" />
        <span>{formatDate(date, { weekday: "short", month: "short", day: "numeric" })}</span>
        <select aria-label="Scoreboard date" value={date} onChange={(event) => onChange(event.target.value)}>
          {demoDates.map((item) => <option key={item} value={item}>{formatDate(item, { weekday: "long", month: "long", day: "numeric", year: "numeric" })}</option>)}
        </select>
      </div>
      <button type="button" aria-label="Next date" disabled={index === demoDates.length - 1} onClick={() => onChange(demoDates[index + 1])}><ChevronRight size={18} /></button>
    </div>
  );
}

function SlateSummary({ live, upcoming, final }: { live: number; upcoming: number; final: number }) {
  const total = live + upcoming + final;
  return (
    <div className="slate-summary">
      <div className="summary-heading"><span className="summary-icon"><Trophy size={17} /></span><h3>Daily slate</h3><span>{total} games</span></div>
      <div className="slate-bar" aria-hidden="true">
        {live > 0 && <span className="bar-live" style={{ flex: live }} />}
        {upcoming > 0 && <span className="bar-upcoming" style={{ flex: upcoming }} />}
        {final > 0 && <span className="bar-final" style={{ flex: final }} />}
      </div>
      <div className="summary-legend">
        <span><i className="legend-live" /> Live <b>{live}</b></span>
        <span><i className="legend-upcoming" /> Upcoming <b>{upcoming}</b></span>
        <span><i className="legend-final" /> Final <b>{final}</b></span>
      </div>
    </div>
  );
}

export function Scoreboard({ mode = "dashboard", initialDate = defaultDate }: { mode?: "dashboard" | "schedule"; initialDate?: string }) {
  const router = useRouter();
  const [date, setDate] = useState<string>(initialDate);
  const [filter, setFilter] = useState<Filter>("all");
  const dailyGames = games.filter((game) => game.date === date);
  const live = dailyGames.filter((game) => game.status === "live");
  const upcoming = dailyGames.filter((game) => game.status === "upcoming");
  const final = dailyGames.filter((game) => game.status === "final");
  const filtered = dailyGames.filter((game) => filter === "all" || game.status === filter);
  function changeDate(nextDate: string) {
    setDate(nextDate);
    if (mode === "schedule") router.push(nextDate === defaultDate ? "/scores" : `/scores/${nextDate}`);
  }

  return (
    <div className="page-container dashboard">
      <div className="dashboard-heading">
        <div>
          <div className="section-eyebrow"><span className="eyebrow-line" /> NBA · 2026–27 REGULAR SEASON</div>
          <h1>{mode === "dashboard" ? "Game center" : "Scores & schedule"}</h1>
          <p>{mode === "dashboard" ? "Your courtside view of scores, fixtures and results." : "Browse the complete daily NBA scoreboard."}</p>
        </div>
        <DatePicker date={date} onChange={changeDate} />
      </div>
      <div className="demo-notice"><span className="demo-notice-dot" /> Demo feed <span className="demo-separator">·</span> Simulated games and scores <span className="demo-separator">·</span> All times ET</div>

      {mode === "dashboard" ? (
        <>
          <div className="dashboard-grid">
            <section aria-labelledby="live-title" className="live-section">
              <div className="dashboard-section-heading">
                <h2 id="live-title"><Radio size={21} className="heading-live-icon" /> Live games</h2>
                <span className="count-badge">{live.length}</span>
              </div>
              <div className="live-cards">
                {live.length ? live.map((game, index) => <GameCard key={game.id} game={game} featured={index === 0} />) : <div className="empty-panel">No live games for this date.</div>}
              </div>
            </section>
            <aside className="upcoming-section" aria-labelledby="upcoming-title">
              <div className="dashboard-section-heading">
                <h2 id="upcoming-title"><CalendarDays size={20} /> Upcoming</h2>
                <span className="count-badge">{upcoming.length}</span>
              </div>
              <FixtureList games={upcoming} />
              <SlateSummary live={live.length} upcoming={upcoming.length} final={final.length} />
              <Link href={date === defaultDate ? "/scores" : `/scores/${date}`} className="all-scores-link">Full scoreboard <ArrowRight size={16} /></Link>
            </aside>
          </div>
          <section className="final-section" aria-labelledby="final-title">
            <div className="dashboard-section-heading">
              <h2 id="final-title"><Trophy size={20} /> Final scores</h2>
              <span className="count-badge">{final.length}</span>
            </div>
            {final.length ? <div className="final-grid">{final.map((game) => <GameCard key={game.id} game={game} />)}</div> : <div className="empty-panel">No final scores for this date.</div>}
          </section>
        </>
      ) : (
        <section className="schedule-section" aria-label="Daily games">
          <div className="filter-tabs" aria-label="Filter games">
            {(["all", "live", "upcoming", "final"] as const).map((item) => (
              <button key={item} type="button" className={filter === item ? "selected" : ""} aria-pressed={filter === item} onClick={() => setFilter(item)}>
                {item === "all" ? "All games" : item.charAt(0).toUpperCase() + item.slice(1)}
              </button>
            ))}
          </div>
          {filtered.length ? <div className="schedule-grid">{filtered.map((game) => <GameCard key={game.id} game={game} />)}</div> : <div className="empty-panel">No games match this filter.</div>}
        </section>
      )}
    </div>
  );
}
