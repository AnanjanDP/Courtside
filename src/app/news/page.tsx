import type { Metadata } from "next";
import { NewsView } from "@/components/nba/news-view";

export const metadata: Metadata = { title: "NBA News" };
export default function NewsPage() { return <NewsView />; }
