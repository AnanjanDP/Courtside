import OpenAI from "openai";
import { toResponseInputItems } from "openai/lib/responses/ResponseInputItems";
import { instructions, modelMessages, type Model } from "./agent";
import type { ChatMessage } from "./contracts";
import type { AssistantTool } from "./mcp";

export function createModel(messages: ChatMessage[], tools: AssistantTool[], apiKey: string, client = new OpenAI({ apiKey, timeout: 45000, maxRetries: 1 })): Model {
  const input: OpenAI.Responses.ResponseInput = modelMessages(messages);
  const functions: OpenAI.Responses.Tool[] = tools.map((tool) => ({
    type: "function", name: tool.name, description: tool.description,
    parameters: tool.inputSchema, strict: false,
  }));
  let first = true;
  return async (outputs) => {
    for (const output of outputs ?? []) input.push({ type: "function_call_output", ...output });
    const response = await client.responses.create({
      model: process.env.OPENAI_MODEL ?? "gpt-5-mini", instructions, input, tools: functions,
      tool_choice: first ? "required" : "auto", max_output_tokens: 2200, store: false,
    });
    first = false;
    input.push(...toResponseInputItems(response.output));
    return {
      text: response.output_text,
      calls: response.output.flatMap((item) => item.type === "function_call"
        ? [{ id: item.call_id, name: item.name, arguments: item.arguments }] : []),
    };
  };
}
