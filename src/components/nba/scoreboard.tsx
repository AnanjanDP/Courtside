"use client";

import { useState, useSyncExternalStore } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { ArrowRight, CalendarDays, ChevronLeft, ChevronRight, Radio, Trophy } from "lucide-react";
import { easternDate, formatDate, isIsoDate, shiftDate, type NbaGame, type GameStatus } from "@/lib/nba/types";
import { GameCard } from "@/components/nba/game-card";
import { FixtureList } from "@/components/nba/fixture-list";
import { FeedLoading, FeedNotice } from "@/components/nba/feed-state";
import { useNbaResource } from "@/components/nba/use-nba-resource";

type Filter = "all" | GameStatus;
const subscribe = (callback: () => void) => {
  const timer = window.setInterval(callback, 60_000);
  return () => window.clearInterval(timer);
};
const serverDate = () => "";

function DatePicker({ date, onChange }: { date: string; onChange: (date: string) => void }) {
  return (
    <div className="date-picker" aria-label="Choose scoreboard date">
      <button type="button" aria-label="Previous date" onClick={() => onChange(shiftDate(date, -1))}><ChevronLeft size={18} /></button>
      <div className="date-select">
        <CalendarDays size={17} aria-hidden="true" />
        <span>{formatDate(date, { weekday: "short", month: "short", day: "numeric" })}</span>
        <input type="date" aria-label="Scoreboard date" value={date} onClick={(event) => event.currentTarget.showPicker?.()}
          onChange={(event) => { if (isIsoDate(event.target.value)) onChange(event.target.value); }} />
      </div>
      <button type="button" aria-label="Next date" onClick={() => onChange(shiftDate(date, 1))}><ChevronRight size={18} /></button>
    </div>
  );
}

function SlateSummary({ live, upcoming, final, other }: { live: number; upcoming: number; final: number; other: number }) {
  return (
    <div className="slate-summary">
      <div className="summary-heading"><span className="summary-icon"><Trophy size={17} /></span><h3>Daily slate</h3><span>{live + upcoming + final + other} games</span></div>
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

export function Scoreboard({ mode = "dashboard", initialDate = "" }: { mode?: "dashboard" | "schedule"; initialDate?: string }) {
  const today = useSyncExternalStore(subscribe, easternDate, serverDate);
  const [selectedDate, setSelectedDate] = useState(initialDate);
  const [filter, setFilter] = useState<Filter>("all");
  const router = useRouter();
  const date = selectedDate || today;
  const feed = useNbaResource<NbaGame[]>(date ? "scoreboard" : null, { date }, date === today ? 60_000 : 0);
  const games = feed.response?.data ?? [];
  const live = games.filter((game) => game.status === "live");
  const upcoming = games.filter((game) => game.status === "upcoming");
  const final = games.filter((game) => game.status === "final");
  const other = games.filter((game) => game.status === "other");
  const primary = live.length ? live : upcoming.length ? upcoming : final.length ? final : other;
  const primaryTitle = live.length ? "Live games" : upcoming.length ? "Scheduled games" : final.length ? "Final scores" : "Games";
  const filtered = games.filter((game) => filter === "all" || game.status === filter);

  function changeDate(nextDate: string) {
    setSelectedDate(nextDate);
    if (mode === "schedule") router.push(nextDate === today ? "/scores" : `/scores/${nextDate}`);
  }

  return (
    <div className="page-container dashboard">
      <div className="dashboard-heading">
        <div>
          <div className="section-eyebrow"><span className="eyebrow-line" /> NBA · SCOREBOARD</div>
          <h1>{mode === "dashboard" ? "Game center" : "Scores & schedule"}</h1>
          <p>{mode === "dashboard" ? "Your courtside view of scores, fixtures and results." : "Browse the complete daily NBA scoreboard."}</p>
        </div>
        {date && <DatePicker date={date} onChange={changeDate} />}
      </div>
      <div className="demo-notice"><span className="demo-notice-dot" /> ESPN public feed · All times ET
        {feed.response && <span className="feed-updated"> · Updated {new Intl.DateTimeFormat("en-US", { timeZone: "America/New_York", hour: "numeric", minute: "2-digit" }).format(new Date(feed.response.updatedAt))}</span>}
      </div>
      <FeedNotice error={feed.error} stale={feed.response?.stale} retry={feed.retry} />
      {(!date || feed.loading) && <FeedLoading />}
      {date && !feed.loading && !feed.response && feed.error && <div className="empty-panel">Scores could not be loaded. Retry to refresh the feed.</div>}
      {feed.response && (mode === "dashboard" ? (
        <>
          <div className="dashboard-grid">
            <section aria-labelledby="live-title" className="live-section">
              <div className="dashboard-section-heading">
                <h2 id="live-title">{live.length ? <Radio size={21} className="heading-live-icon" /> : <CalendarDays size={21} />} {primaryTitle}</h2><span className="count-badge">{primary.length}</span>
              </div>
              <div className="live-cards">
                {primary.length ? primary.map((game, index) => <GameCard key={game.id} game={game} featured={index === 0} />) : <div className="empty-panel">No games are scheduled for this date.</div>}
              </div>
            </section>
            <aside className="upcoming-section" aria-labelledby="upcoming-title">
              <div className="dashboard-section-heading"><h2 id="upcoming-title"><CalendarDays size={20} /> {live.length ? "Upcoming" : "Daily overview"}</h2>{live.length > 0 && <span className="count-badge">{upcoming.length}</span>}</div>
              {live.length > 0 && <FixtureList games={upcoming} />}
              <SlateSummary live={live.length} upcoming={upcoming.length} final={final.length} other={other.length} />
              <Link href={date === today ? "/scores" : `/scores/${date}`} className="all-scores-link">Full scoreboard <ArrowRight size={16} /></Link>
              {!live.length && <Link href="/standings" className="all-scores-link sidebar-link">League standings <ArrowRight size={16} /></Link>}
            </aside>
          </div>
          {primary !== final && <section className="final-section" aria-labelledby="final-title">
            <div className="dashboard-section-heading"><h2 id="final-title"><Trophy size={20} /> Final scores</h2><span className="count-badge">{final.length}</span></div>
            {final.length ? <div className="final-grid">{final.map((game) => <GameCard key={game.id} game={game} />)}</div> : <div className="empty-panel">No final scores for this date.</div>}
          </section>}
          {primary !== other && other.length > 0 && <section className="final-section"><div className="dashboard-section-heading"><h2>Other updates</h2></div><div className="final-grid">{other.map((game) => <GameCard key={game.id} game={game} />)}</div></section>}
        </>
      ) : (
        <section className="schedule-section" aria-label="Daily games">
          <div className="filter-tabs" aria-label="Filter games">
            {(["all", "live", "upcoming", "final", ...(other.length ? ["other" as const] : [])] as const).map((item) => (
              <button key={item} type="button" className={filter === item ? "selected" : ""} aria-pressed={filter === item} onClick={() => setFilter(item)}>
                {item === "all" ? "All games" : item.charAt(0).toUpperCase() + item.slice(1)}
              </button>
            ))}
          </div>
          {filtered.length ? <div className="schedule-grid">{filtered.map((game) => <GameCard key={game.id} game={game} />)}</div> : <div className="empty-panel">No games match this date and filter.</div>}
        </section>
      ))}
    </div>
  );
}
