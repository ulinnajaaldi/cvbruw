import { McpServer } from "@modelcontextprotocol/server";
import { registerResumePrompts } from "./prompts";
import { registerResumeResources } from "./resources";
import { registerResumeTools } from "./tools";

export const SERVER_NAME = "cvbruw";
export const SERVER_VERSION = "0.1.0";

export interface CreateCvbruwServerOptions {
	/** "stdio" locally, "http" for the deployed Streamable HTTP endpoint. */
	mode: "stdio" | "http";
	/** Public origin of the web app, used for editor links (e.g. https://cvbruw.app). */
	origin: string;
}

/**
 * Builds the cvbruw MCP server: one stateless resume toolkit shared by the
 * local stdio process and the /mcp HTTP endpoint.
 */
export function createCvbruwServer(
	options: CreateCvbruwServerOptions,
): McpServer {
	const server = new McpServer(
		{ name: SERVER_NAME, version: SERVER_VERSION },
		{ maxToolInputElements: 200_000 },
	);

	registerResumeTools(
		server,
		{ mode: options.mode, origin: options.origin },
		{ allowFileWrite: options.mode === "stdio" },
	);
	registerResumeResources(server, {
		mode: options.mode,
		origin: options.origin,
	});
	registerResumePrompts(server);

	return server;
}
