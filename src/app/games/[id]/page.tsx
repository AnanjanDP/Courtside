import { Suspense } from "react";
import { FeedLoading } from "@/components/nba/feed-state";
import { GameDetailView } from "@/components/nba/game-detail-view";

async function GameContent({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  return <GameDetailView id={id} />;
}

export default function GamePage({ params }: { params: Promise<{ id: string }> }) {
  return <Suspense fallback={<div className="page-container"><FeedLoading /></div>}><GameContent params={params} /></Suspense>;
}
