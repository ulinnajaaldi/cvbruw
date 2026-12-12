import { createMcpHandler } from "@modelcontextprotocol/server";
import { createCvbruwServer } from "./server";

/**
 * Streamable HTTP MCP endpoint. The handler builds a fresh server per request,
 * which is what makes the endpoint stateless and safe to scale on Vercel.
 */
/** Set CVBRUW_WEB_ORIGIN when the public origin differs from the request URL (custom domain, proxy). */
function resolveOrigin(requestInfo: Request): string {
	const configured = process.env.CVBRUW_WEB_ORIGIN?.trim();
	if (configured) return configured.replace(/\/+$/, "");
	return new URL(requestInfo.url).origin;
}

const FALLBACK_ORIGIN = "http://localhost:3000";

const handler = createMcpHandler(({ requestInfo }) =>
	createCvbruwServer({
		mode: "http",
		origin: requestInfo ? resolveOrigin(requestInfo) : FALLBACK_ORIGIN,
	}),
);

function allowedOrigins(): string[] {
	return (process.env.MCP_ALLOWED_ORIGINS ?? "")
		.split(",")
		.map((value) => value.trim())
		.filter(Boolean);
}

/**
 * Browser requests are allowed from the app itself and from the configured
 * allow-list; requests without an Origin header (CLI, desktop clients,
 * server-to-server) pass through. This is not authentication - the endpoint is
 * stateless and only touches the document in the request.
 */
function isRejectedOrigin(request: Request): boolean {
	const origin = request.headers.get("origin");
	if (!origin) return false;
	try {
		if (origin === new URL(request.url).origin) return false;
	} catch {
		return true;
	}
	return !allowedOrigins().includes(origin);
}

function corsHeaders(origin: string | null): Record<string, string> {
	const headers: Record<string, string> = {
		"Access-Control-Allow-Methods": "GET, POST, DELETE, OPTIONS",
		"Access-Control-Allow-Headers":
			"content-type, authorization, mcp-protocol-version, mcp-session-id, last-event-id",
		"Access-Control-Expose-Headers": "mcp-session-id, mcp-protocol-version",
		"Access-Control-Max-Age": "600",
		Vary: "Origin",
	};
	if (origin) headers["Access-Control-Allow-Origin"] = origin;
	return headers;
}

/** Entry point for the TanStack Start /mcp server route. */
export async function handleMcpRequest(request: Request): Promise<Response> {
	const origin = request.headers.get("origin");

	if (isRejectedOrigin(request)) {
		return Response.json(
			{
				jsonrpc: "2.0",
				error: { code: -32600, message: "Origin not allowed" },
				id: null,
			},
			{ status: 403, headers: corsHeaders(null) },
		);
	}

	if (request.method === "OPTIONS") {
		return new Response(null, { status: 204, headers: corsHeaders(origin) });
	}

	let response: Response;
	try {
		response = await handler.fetch(request);
	} catch (error) {
		const message = error instanceof Error ? error.message : String(error);
		return Response.json(
			{
				jsonrpc: "2.0",
				error: { code: -32603, message: `MCP handler failed: ${message}` },
				id: null,
			},
			{ status: 500, headers: corsHeaders(origin) },
		);
	}

	const headers = new Headers(response.headers);
	for (const [key, value] of Object.entries(corsHeaders(origin))) {
		headers.set(key, value);
	}
	headers.set("Cache-Control", "no-store");
	return new Response(response.body, {
		status: response.status,
		statusText: response.statusText,
		headers,
	});
}

/** Exposed for tests: the raw SDK handler. */
export const mcpHandler = handler;
