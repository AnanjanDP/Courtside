import { Suspense } from "react";
import { notFound } from "next/navigation";
import { Scoreboard } from "@/components/nba/scoreboard";
import { FeedLoading } from "@/components/nba/feed-state";
import { isIsoDate } from "@/lib/nba/types";

async function DatedContent({ params }: { params: Promise<{ date: string }> }) {
  const { date } = await params;
  if (!isIsoDate(date)) notFound();
  return <Scoreboard key={date} mode="schedule" initialDate={date} />;
}

export default function DatedScoresPage({ params }: { params: Promise<{ date: string }> }) {
  return <Suspense fallback={<div className="page-container"><FeedLoading /></div>}><DatedContent params={params} /></Suspense>;
}
