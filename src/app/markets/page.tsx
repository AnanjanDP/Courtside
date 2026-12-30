import type { Metadata } from "next";
import { MarketsView } from "@/components/odds/markets-view";

export const metadata: Metadata = { title: "Market dashboard" };
export default function MarketsPage() { return <MarketsView />; }
