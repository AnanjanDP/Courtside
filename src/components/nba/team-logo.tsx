import Image from "next/image";
import type { NbaTeam } from "@/lib/nba/types";

const localLogos = new Set(["BOS", "NYK", "GSW", "LAL", "DEN", "PHX", "DAL", "HOU", "MIA", "MIL", "OKC", "PHI", "DET", "ORL"]);

export function TeamLogo({ team, size = 42 }: { team: NbaTeam; size?: number }) {
  const src = localLogos.has(team.abbreviation) ? `/teams/${team.abbreviation.toLowerCase()}.svg` : team.logo;
  if (!src) return <span className="logo-fallback" style={{ width: size, height: size }}>{team.abbreviation}</span>;
  return <Image className="team-logo" src={src} alt="" width={size} height={size} unoptimized />;
}
