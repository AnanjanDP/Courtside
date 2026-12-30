import type { Metadata } from "next";
import { Scoreboard } from "@/components/nba/scoreboard";

export const metadata: Metadata = { title: "Scores & schedule" };

export default function ScoresPage() {
  return <Scoreboard mode="schedule" />;
}
