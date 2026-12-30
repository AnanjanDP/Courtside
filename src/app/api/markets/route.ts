import { getOddsApiBoard, oddsApiStatus } from "@/lib/odds/odds-api";
import { withOperations } from "@/lib/infra/operations";
import { connection } from "next/server";

const handle = withOperations("markets", async (request: Request) => {
  const resource = new URL(request.url).searchParams.get("resource");
  if (resource !== "status" && resource !== "odds-api") {
    return Response.json({ error: "Unknown market resource." }, { status: 400 });
  }
  try {
    const result = resource === "status" ? oddsApiStatus() : await getOddsApiBoard();
    return Response.json(result, { headers: { "Cache-Control": "no-store" } });
  } catch (error) {
    return Response.json({ error: error instanceof Error ? error.message : "Odds feed unavailable." }, {
      status: 503, headers: { "Cache-Control": "no-store" },
    });
  }
});

export async function GET(request: Request) {
  await connection();
  return handle(request);
}
