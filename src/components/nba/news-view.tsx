"use client";

import { useState } from "react";
import { ArrowUpRight, Newspaper } from "lucide-react";
import { FeedLoading, FeedNotice } from "@/components/nba/feed-state";
import { useNbaResource } from "@/components/nba/use-nba-resource";
import type { NbaNewsArticle } from "@/lib/nba/types";

function publishedDate(value: string) {
  const date = new Date(value);
  return Number.isFinite(date.getTime()) ? new Intl.DateTimeFormat("en-US", {
    timeZone: "America/New_York", month: "short", day: "numeric", year: "numeric", hour: "numeric", minute: "2-digit",
  }).format(date) + " ET" : "Date unavailable";
}

export function NewsView() {
  const feed = useNbaResource<NbaNewsArticle[]>("news", {}, 300_000);
  const [filter, setFilter] = useState<"all" | "transactions">("all");
  const articles = (feed.response?.data ?? []).filter((article) => filter === "all" || article.isTransaction);
  return <div className="page-container dashboard">
    <div className="dashboard-heading"><div><div className="section-eyebrow"><span className="eyebrow-line" /> NBA · NEWSROOM</div>
      <h1>NBA news</h1><p>Latest headlines and roster movement from the NBA.</p></div></div>
    <div className="demo-notice"><span className="demo-notice-dot" /> ESPN public feed</div>
    <div className="filter-tabs" aria-label="Filter news">{([ ["all", "All headlines"], ["transactions", "Trades & signings"] ] as const).map(([value, label]) =>
      <button type="button" key={value} aria-pressed={filter === value} className={filter === value ? "selected" : ""} onClick={() => setFilter(value)}>{label}</button>)}</div>
    {feed.loading && <FeedLoading />}<FeedNotice error={feed.error} stale={feed.response?.stale} retry={feed.retry} />
    {feed.response && (articles.length ? <div className="news-list">{articles.map((article) =>
      <a className="news-item" href={article.url} target="_blank" rel="noreferrer" key={article.id}>
        <span className="news-icon"><Newspaper size={20} aria-hidden="true" /></span>
        <div><div className="news-meta">ESPN · {publishedDate(article.published)} {article.isTransaction && <span> · Roster news</span>}</div>
          <h2>{article.headline}</h2></div><ArrowUpRight size={18} aria-hidden="true" />
      </a>)}</div> : <div className="empty-panel">{filter === "transactions" ? "No trade or signing headlines in the current feed." : "No headlines are available right now."}</div>)}
  </div>;
}
