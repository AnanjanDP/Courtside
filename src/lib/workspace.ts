import { BarChart3, Code2 } from "lucide-react";

export const workspaceModules = [
  {
    slug: "statistics",
    title: "Statistics",
    description: "Explore team and player performance through clear, comparable metrics.",
    icon: BarChart3,
    tone: "blue",
  },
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
  { href: "/statistics", label: "Statistics" },
  { href: "/odds", label: "Odds" },
  { href: "/developers", label: "Developers" },
];
