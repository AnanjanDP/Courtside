import { BarChart3, Code2, Gauge } from "lucide-react";

export const workspaceModules = [
  {
    slug: "statistics",
    title: "Statistics",
    description: "Explore team and player performance through clear, comparable metrics.",
    icon: BarChart3,
    tone: "blue",
  },
  {
    slug: "odds",
    title: "Odds tools",
    description: "Convert odds formats and understand implied probabilities.",
    icon: Gauge,
    tone: "purple",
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
  ...workspaceModules.map((module) => ({
    href: `/${module.slug}`,
    label: module.slug === "developers" ? "Developers" : module.slug === "odds" ? "Odds" : module.title,
  })),
];
