import { chatRequest } from "@/lib/assistant/contracts";
import { connectCourtside } from "@/lib/assistant/mcp";
import { runAssistant } from "@/lib/assistant/agent";
import { createModel, LocalModelError } from "@/lib/assistant/ollama";
import { prepareComparison } from "@/lib/assistant/comparison";
import { withOperations } from "@/lib/infra/operations";
import { distributedCount } from "@/lib/infra/feed-store";

let localBucket = -1;
let localCount = 0;

async function withinCapacity() {
  const bucket = Math.floor(Date.now() / 60000);
  const configured = Number(process.env.ASSISTANT_REQUESTS_PER_MINUTE ?? 10);
  const limit = Number.isSafeInteger(configured) && configured > 0 ? configured : 10;
  const shared = await distributedCount("assistant:requests:" + bucket);
  if (shared !== null) return shared <= limit;
  if (bucket !== localBucket) { localBucket = bucket; localCount = 0; }
  return ++localCount <= limit;
}

const json = (body: unknown, status = 200) => Response.json(body, { status, headers: { "Cache-Control": "no-store" } });

const handle = withOperations("assistant", async (request) => {
  if (Number(request.headers.get("content-length") ?? 0) > 80000) return json({ error: "Request is too large." }, 413);
  let body: unknown;
  try {
    const raw = await request.text();
    if (raw.length > 80000) return json({ error: "Request is too large." }, 413);
    body = JSON.parse(raw);
  } catch { return json({ error: "Invalid request." }, 400); }
  const parsed = chatRequest.safeParse(body);
  if (!parsed.success) return json({ error: "Please provide a valid conversation." }, 400);
  if (!await withinCapacity()) return json({ error: "Assistant capacity reached. Please try again in a minute." }, 429);

  let connection;
  try { connection = await connectCourtside(); }
  catch { return json({ error: "Courtside MCP is unavailable. Start the MCP HTTP server and try again." }, 503); }
  try {
    const comparison = await prepareComparison(parsed.data.messages.at(-1)!.content, connection);
    if (comparison) return json(comparison);
    const model = createModel(parsed.data.messages, connection.tools);
    const answer = await runAssistant(connection, model);
    return json(answer);
  } catch (error) {
    if (error instanceof LocalModelError) return json({ error: "Ollama is unavailable. Start Ollama and install the configured model." }, 503);
    return json({ error: "The assistant could not complete this request. Please try again." }, 502);
  } finally { await connection.close().catch(() => {}); }
});

export async function POST(request: Request) { return handle(request); }
