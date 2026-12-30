import { z } from "zod";
import { instructions, type Model } from "./agent";
import type { ChatMessage } from "./contracts";
import type { AssistantTool } from "./mcp";

const replySchema = z.object({
  message: z.object({
    content: z.string().default(""),
    thinking: z.string().optional(),
    tool_calls: z.array(z.object({
      function: z.object({
        name: z.string(),
        arguments: z.union([z.record(z.string(), z.unknown()), z.string()]),
      }).passthrough(),
    }).passthrough()).optional(),
  }).passthrough(),
});

type OllamaMessage = {
  role: string;
  content: string;
  tool_name?: string;
  tool_calls?: z.infer<typeof replySchema>["message"]["tool_calls"];
  thinking?: string;
};

export class LocalModelError extends Error {}

export function createModel(messages: ChatMessage[], tools: AssistantTool[], fetcher: typeof fetch = fetch): Model {
  const base = new URL(process.env.OLLAMA_URL ?? "http://localhost:11434");
  if (!["http:", "https:"].includes(base.protocol)) throw new LocalModelError("Invalid Ollama URL.");
  const endpoint = new URL("api/chat", base.href.endsWith("/") ? base : base.href + "/");
  const history: OllamaMessage[] = [{ role: "system", content: instructions }, ...messages];
  const names = new Map<string, string>();
  const functions = tools.map((tool) => ({
    type: "function", function: { name: tool.name, description: tool.description, parameters: tool.inputSchema },
  }));
  let nextId = 0;
  let retried = false;
  return async (outputs) => {
    for (const output of outputs ?? []) {
      history.push({ role: "tool", tool_name: names.get(output.call_id) ?? "unknown", content: output.output });
    }
    for (;;) {
      let reply: z.infer<typeof replySchema>;
      try {
        const response = await fetcher(endpoint, {
          method: "POST", headers: { "Content-Type": "application/json" }, cache: "no-store",
          body: JSON.stringify({
            model: process.env.OLLAMA_MODEL ?? "qwen3:4b", messages: history, tools: functions,
            stream: false, think: false, options: { num_ctx: 8192, num_predict: 768 },
          }),
          signal: AbortSignal.timeout(180000),
        });
        if (!response.ok) throw new Error("Ollama returned an error.");
        reply = replySchema.parse(await response.json());
      } catch { throw new LocalModelError("Ollama is unavailable or the model is not installed."); }
      const message = reply.message;
      const calls = (message.tool_calls ?? []).map((call) => {
        const id = String(++nextId);
        names.set(id, call.function.name);
        return { id, name: call.function.name, arguments: typeof call.function.arguments === "string"
          ? call.function.arguments : JSON.stringify(call.function.arguments) };
      });
      history.push({ ...message, role: "assistant" });
      if (!calls.length && tools.length && nextId === 0 && !retried) {
        retried = true;
        history.push({ role: "user", content: "Retrieve supporting Courtside data using the available tools before answering." });
        continue;
      }
      return { text: message.content, calls };
    }
  };
}
