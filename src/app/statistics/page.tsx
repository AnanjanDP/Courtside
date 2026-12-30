import type { Metadata } from "next";
import { StatisticsView } from "@/components/nba/statistics-view";

export const metadata: Metadata = { title: "Statistics" };
export default function StatisticsPage() { return <StatisticsView />; }
