import Image from "next/image";
import type { Team } from "@/lib/nba/mock-data";

export function TeamLogo({ team, size = 42 }: { team: Team; size?: number }) {
  return <Image className="team-logo" src={`/teams/${team.id}.svg`} alt="" width={size} height={size} unoptimized />;
}
