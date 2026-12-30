import type { Metadata } from "next";
import { MarketsView } from "@/components/odds/markets-view";

export const metadata: Metadata = { title: "NBA odds analysis" };

export default function OddsPage() { return <MarketsView />; }
