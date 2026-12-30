import { getNbaResource, NbaServiceError } from "@/lib/nba/service";
import { withOperations } from "@/lib/infra/operations";
import { connection } from "next/server";

const handle = withOperations("nba", async (request: Request) => {
  const params = new URL(request.url).searchParams;
  try {
    const result = await getNbaResource(params.get("resource") ?? "", params);
    return Response.json(result, { headers: { "Cache-Control": "no-store" } });
  } catch (error) {
    const failure = error instanceof NbaServiceError ? error : new NbaServiceError("The NBA data feed is unavailable.");
    return Response.json({ error: failure.message }, {
      status: failure.status,
      headers: { "Cache-Control": "no-store", ...(failure.retryAfter ? { "Retry-After": String(failure.retryAfter) } : {}) },
    });
  }
});

export async function GET(request: Request) {
  await connection();
  return handle(request);
}
