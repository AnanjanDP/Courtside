import { metricsText } from "@/lib/infra/operations";
import { connection } from "next/server";

export async function GET() {
  await connection();
  return new Response(await metricsText(), { headers: { "Content-Type": "text/plain; version=0.0.4; charset=utf-8", "Cache-Control": "no-store" } });
}
