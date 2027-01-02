import { Suspense } from "react";
import { notFound } from "next/navigation";
import { FeedLoading } from "@/components/nba/feed-state";
import { TeamDetailView } from "@/components/nba/team-detail-view";

async function TeamContent({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  if (!/^\d{1,3}$/.test(id)) notFound();
  return <TeamDetailView id={id} />;
}

export default function TeamPage({ params }: { params: Promise<{ id: string }> }) {
  return <Suspense fallback={<div className="page-container"><FeedLoading /></div>}><TeamContent params={params} /></Suspense>;
}
