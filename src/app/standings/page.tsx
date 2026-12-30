import type { Metadata } from "next";
import { StandingsView } from "@/components/nba/standings-view";

export const metadata: Metadata = { title: "Standings" };
export default function StandingsPage() { return <StandingsView />; }
