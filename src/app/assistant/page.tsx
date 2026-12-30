import type { Metadata } from "next";
import { AssistantChat } from "@/components/assistant-chat";

export const metadata: Metadata = { title: "AI assistant" };

export default function AssistantPage() {
  return <AssistantChat />;
}
