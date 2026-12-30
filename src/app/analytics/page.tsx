import type { Metadata } from "next";
import { TeamComparisonView } from "@/components/nba/team-comparison-view";

export const metadata: Metadata = { title: "Team analytics" };
export default function AnalyticsPage() { return <TeamComparisonView />; }
