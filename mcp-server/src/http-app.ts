import { createMcpExpressApp } from "@modelcontextprotocol/express";
import { toNodeHandler } from "@modelcontextprotocol/node";
import { createMcpHandler } from "@modelcontextprotocol/server";
import { CourtsideClient } from "./courtside.js";
import { createCourtsideServer } from "./server.js";

export function createHttpApp(host: string, client = new CourtsideClient()) {
  const handler = createMcpHandler(() => createCourtsideServer(client), { responseMode: "json" });
  const node = toNodeHandler(handler);
  const app = createMcpExpressApp({ host });
  app.get("/health", (_request, response) => response.json({ status: "alive" }));
  app.all("/mcp", (request, response) => { void node(request, response, request.body); });
  return { app, close: () => handler.close() };
}
