import { createHttpApp } from "./http-app.js";

const host = process.env.HOST ?? "127.0.0.1";
const port = Number(process.env.PORT ?? 3100);
if (!Number.isSafeInteger(port) || port < 1 || port > 65535) throw new Error("Invalid port.");
const { app, close: closeHandler } = createHttpApp(host);
const listener = app.listen(port, host, () => console.error(`Courtside MCP HTTP listening on port ${port}`));
const close = () => { listener.close(); void closeHandler(); };
process.on("SIGINT", close);
process.on("SIGTERM", close);
