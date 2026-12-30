import { notFound } from "next/navigation";
import { Scoreboard } from "@/components/nba/scoreboard";
import { defaultDate, demoDates } from "@/lib/nba/mock-data";

export function generateStaticParams() {
  return demoDates.filter((date) => date !== defaultDate).map((date) => ({ date }));
}

export default async function DatedScoresPage({ params }: { params: Promise<{ date: string }> }) {
  const { date } = await params;
  if (!demoDates.some((item) => item === date)) notFound();
  return <Scoreboard key={date} mode="schedule" initialDate={date} />;
}
