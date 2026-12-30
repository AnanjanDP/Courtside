import { z } from "zod";

export const chatRequest = z.object({
  messages: z.array(z.object({
    role: z.enum(["user", "assistant"]),
    content: z.string().trim().min(1).max(6000),
  })).min(1).max(12),
}).refine(({ messages }) => messages.at(-1)?.role === "user", "The final message must be from the user.");

export type ChatMessage = z.infer<typeof chatRequest>["messages"][number];
export type Source = { label: string; href: string };
export type AssistantAnswer = { answer: string; sources: Source[] };
