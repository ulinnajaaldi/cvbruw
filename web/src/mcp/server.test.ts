import {
	Client,
	StreamableHTTPClientTransport,
} from "@modelcontextprotocol/client";
import { afterEach, beforeAll, describe, expect, it } from "vitest";
import sampleData from "#/lib/sample-resume-data.json";
import type { ResumeData } from "#/lib/types";
import { handleMcpRequest } from "./http";

const SAMPLE = sampleData as ResumeData;

/** First text block of a tool result, parsed as JSON when possible. */
function textBlock(result: Awaited<ReturnType<Client["callTool"]>>): string {
	const block = result.content?.[0];
	if (block?.type !== "text") throw new Error("expected a text block");
	return block.text;
}

function jsonBlock(
	result: Awaited<ReturnType<Client["callTool"]>>,
): Record<string, unknown> {
	return JSON.parse(textBlock(result)) as Record<string, unknown>;
}

describe("cvbruw MCP server over HTTP", () => {
	let client: Client;

	beforeAll(async () => {
		client = new Client(
			{ name: "cvbruw-test", version: "0.0.0" },
			{ versionNegotiation: { mode: "auto" } },
		);
		const transport = new StreamableHTTPClientTransport(
			new URL("http://test.local/mcp"),
			{
				fetch: (url, init) => handleMcpRequest(new Request(url, init)),
			},
		);
		await client.connect(transport);
	});

	afterEach(() => {
		// keep the single client alive across tests; nothing to reset here
	});

	it("advertises the resume toolkit", async () => {
		const { tools } = await client.listTools();
		const names = tools.map((tool) => tool.name);
		expect(names).toEqual(
			expect.arrayContaining([
				"cvbruw_info",
				"resume_create",
				"resume_get_outline",
				"resume_validate",
				"resume_update_basics",
				"resume_apply_operations",
				"resume_ats_check",
				"resume_job_match",
				"resume_export_pdf",
				"resume_share_link",
			]),
		);
	});

	it("creates, edits and checks a resume", async () => {
		const created = jsonBlock(
			await client.callTool({
				name: "resume_create",
				arguments: { name: "Ada Lovelace" },
			}),
		);
		const resume = created.resume as ResumeData;
		expect(resume.basics.name).toBe("Ada Lovelace");
		expect(resume.sections.length).toBeGreaterThan(0);

		const updated = jsonBlock(
			await client.callTool({
				name: "resume_update_basics",
				arguments: {
					resume,
					patch: { email: "ada@example.com", summary: "Engineer." },
				},
			}),
		);
		const next = updated.resume as ResumeData;
		expect(next.basics.email).toBe("ada@example.com");

		const check = jsonBlock(
			await client.callTool({
				name: "resume_ats_check",
				arguments: { resume: next },
			}),
		);
		const counts = check.counts as Record<string, number>;
		expect(counts.error).toBe(0);
		expect(check.readyToExport).toBe(true);
	});

	it("returns an actionable tool error for a bad section id", async () => {
		const result = await client.callTool({
			name: "resume_remove_item",
			arguments: { resume: SAMPLE, sectionId: "nope", index: 0 },
		});
		expect(result.isError).toBe(true);
		expect(textBlock(result)).toContain("nope");
	});

	it("exposes the authoring resources", async () => {
		const { resources } = await client.listResources();
		const uris = resources.map((resource) => resource.uri);
		expect(uris).toEqual(
			expect.arrayContaining([
				"cvbruw://schema",
				"cvbruw://authoring-guide",
				"cvbruw://ats-rules",
				"cvbruw://sample-resume",
				"cvbruw://skills",
				"cvbruw://app",
			]),
		);

		const guide = await client.readResource({
			uri: "cvbruw://authoring-guide",
		});
		expect(guide.contents[0]).toMatchObject({ mimeType: "text/markdown" });
		expect((guide.contents[0] as { text: string }).text).toContain("ATS");
	});

	it("exposes prompts", async () => {
		const { prompts } = await client.listPrompts();
		expect(prompts.map((prompt) => prompt.name)).toEqual(
			expect.arrayContaining([
				"write-resume",
				"improve-resume",
				"tailor-to-job",
				"ats-review",
			]),
		);
	});

	it("renders a PDF", async () => {
		const result = await client.callTool({
			name: "resume_export_pdf",
			arguments: { resume: SAMPLE },
		});
		const resource = result.content?.find((block) => block.type === "resource");
		expect(resource).toBeDefined();
		const pdf = resource as { resource: { mimeType: string; blob: string } };
		expect(pdf.resource.mimeType).toBe("application/pdf");
		expect(atob(pdf.resource.blob.slice(0, 8))).toContain("%PDF");
	});

	it("builds an editor import link", async () => {
		const result = jsonBlock(
			await client.callTool({
				name: "resume_share_link",
				arguments: { resume: SAMPLE },
			}),
		);
		expect(String(result.url)).toContain("/import#resume=");
	});

	it("rejects unknown origins", async () => {
		const response = await handleMcpRequest(
			new Request("http://test.local/mcp", {
				method: "POST",
				headers: {
					origin: "https://evil.example",
					"content-type": "application/json",
				},
				body: JSON.stringify({ jsonrpc: "2.0", id: 1, method: "tools/list" }),
			}),
		);
		expect(response.status).toBe(403);
	});
});
