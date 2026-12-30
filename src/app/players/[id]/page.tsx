import { Suspense } from "react";
import { FeedLoading } from "@/components/nba/feed-state";
import { PlayerProfileView } from "@/components/nba/player-profile-view";

async function PlayerContent({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  return <PlayerProfileView id={id} />;
}

export default function PlayerPage({ params }: { params: Promise<{ id: string }> }) {
  return <Suspense fallback={<div className="page-container"><FeedLoading /></div>}><PlayerContent params={params} /></Suspense>;
}
