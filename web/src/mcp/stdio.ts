#!/usr/bin/env bun
/**
 * Local cvbruw MCP server over stdio.
 *
 *   cd web && bun src/mcp/stdio.ts
 *
 * Point Claude Desktop / Cursor / Codex at that command. stdout is the JSON-RPC
 * channel - logs go to stderr. Set CVBRUW_WEB_ORIGIN to the deployed app origin
 * so resume_share_link returns production editor links.
 */
import { serveStdio } from "@modelcontextprotocol/server/stdio";
import { createCvbruwServer, SERVER_NAME, SERVER_VERSION } from "./server";

const origin = (
	process.env.CVBRUW_WEB_ORIGIN ?? "http://localhost:3000"
).replace(/\/+$/, "");

const handle = serveStdio(() => createCvbruwServer({ mode: "stdio", origin }));

console.error(
	`${SERVER_NAME} MCP v${SERVER_VERSION} ready on stdio - editor origin: ${origin}`,
);

process.on("SIGINT", () => {
	void handle.close();
});
