import { serveStdio } from "@modelcontextprotocol/server/stdio";
import { createCourtsideServer } from "./server.js";

serveStdio(() => createCourtsideServer());
