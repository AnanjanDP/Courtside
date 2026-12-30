import { Code2 } from "lucide-react";

export const workspaceModules = [
  {
    slug: "developers",
    title: "Developer tools",
    description: "Connect AI applications to Courtside data through MCP.",
    icon: Code2,
    tone: "teal",
  },
] as const;

export const navigation = [
  { href: "/", label: "Game center" },
  { href: "/scores", label: "Scores" },
  { href: "/standings", label: "Standings" },
  { href: "/statistics", label: "Statistics" },
  { href: "/analytics", label: "Analytics" },
  { href: "/odds", label: "Odds" },
  { href: "/developers", label: "Developers" },
];
