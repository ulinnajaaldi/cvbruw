import { createFileRoute } from "@tanstack/react-router";

/**
 * Streamable HTTP MCP endpoint: POST/GET/DELETE /mcp.
 * Stateless by design - every call carries the resume document.
 *
 * The handler is imported lazily so the MCP toolkit (schemas, PDF renderer)
 * only loads for MCP requests instead of every SSR render.
 */
export const Route = createFileRoute("/mcp")({
	server: {
		handlers: {
			ANY: async ({ request }) => {
				const { handleMcpRequest } = await import("#/mcp/http");
				return handleMcpRequest(request);
			},
		},
	},
});
