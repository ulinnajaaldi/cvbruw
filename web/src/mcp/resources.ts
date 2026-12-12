import type { McpServer } from "@modelcontextprotocol/server";
import { ResourceTemplate } from "@modelcontextprotocol/server";
import sampleResume from "#/lib/sample-resume-data.json";
import { getBuiltinSkills } from "#/lib/skills";
import type { ResumeData } from "#/lib/types";
import { APP_META, ATS_RULES, AUTHORING_GUIDE, PRIVACY_NOTE } from "./guide";
import { RESUME_SCHEMA_VERSION, resumeJsonSchema } from "./schema";
import type { McpContext } from "./tools";

const SAMPLE = sampleResume as ResumeData;

function jsonContents(uri: string, value: unknown) {
	return {
		contents: [
			{
				uri,
				mimeType: "application/json",
				text: JSON.stringify(value, null, 2),
			},
		],
	};
}

/**
 * Read-only context for agents: the document contract, authoring rules, a full
 * example, the builtin resume-review skills and app metadata.
 */
export function registerResumeResources(
	server: McpServer,
	context: McpContext,
): void {
	server.registerResource(
		"resume-schema",
		"cvbruw://schema",
		{
			title: "Resume JSON Schema",
			description:
				"JSON Schema (draft 2020-12) for the cvbruw resume document: basics, sections, timeline and freeform items.",
			mimeType: "application/json",
		},
		async (uri) =>
			jsonContents(uri.href, {
				$comment: `cvbruw resume schema v${RESUME_SCHEMA_VERSION}`,
				...resumeJsonSchema,
			}),
	);

	server.registerResource(
		"authoring-guide",
		"cvbruw://authoring-guide",
		{
			title: "Resume authoring guide",
			description:
				"How to write ATS-strong resume content in this data model: field rules, good and weak bullets, editing workflow.",
			mimeType: "text/markdown",
		},
		async (uri) => ({
			contents: [
				{ uri: uri.href, mimeType: "text/markdown", text: AUTHORING_GUIDE },
			],
		}),
	);

	server.registerResource(
		"ats-rules",
		"cvbruw://ats-rules",
		{
			title: "ATS check rules",
			description:
				"The deterministic, offline checks resume_ats_check runs, with severities and thresholds.",
			mimeType: "text/markdown",
		},
		async (uri) => ({
			contents: [{ uri: uri.href, mimeType: "text/markdown", text: ATS_RULES }],
		}),
	);

	server.registerResource(
		"sample-resume",
		"cvbruw://sample-resume",
		{
			title: "Sample resume",
			description: "A complete, valid resume document to copy structure from.",
			mimeType: "application/json",
		},
		async (uri) => jsonContents(uri.href, SAMPLE),
	);

	server.registerResource(
		"skills",
		"cvbruw://skills",
		{
			title: "Builtin resume-review skills",
			description:
				"Index of the resume-review skill library shipped with cvbruw. Read cvbruw://skills/{id} for the full instructions.",
			mimeType: "application/json",
		},
		async (uri) =>
			jsonContents(
				uri.href,
				getBuiltinSkills().map((skill) => ({
					id: skill.id,
					name: skill.name,
					description: skill.description,
					uri: `cvbruw://skills/${skill.id}`,
				})),
			),
	);

	server.registerResource(
		"skill",
		new ResourceTemplate("cvbruw://skills/{id}", { list: undefined }),
		{
			title: "Resume-review skill",
			description:
				"Full text of one builtin resume-review skill (see cvbruw://skills for ids).",
			mimeType: "text/markdown",
		},
		async (uri, variables) => {
			const id = String(variables.id ?? "");
			const skill = getBuiltinSkills().find((entry) => entry.id === id);
			if (!skill) {
				throw new Error(
					`Unknown skill "${id}". Available ids: ${getBuiltinSkills()
						.map((entry) => entry.id)
						.join(", ")}`,
				);
			}
			return {
				contents: [
					{
						uri: uri.href,
						mimeType: "text/markdown",
						text: `# ${skill.name}\n\n${skill.description}\n\n${skill.content}`,
					},
				],
			};
		},
	);

	server.registerResource(
		"app",
		"cvbruw://app",
		{
			title: "cvbruw app metadata",
			description:
				"What cvbruw is, where the editor and MCP endpoint live, and how resume data is stored.",
			mimeType: "application/json",
		},
		async (uri) =>
			jsonContents(uri.href, {
				name: APP_META.name,
				description: APP_META.description,
				origin: context.origin,
				mode: context.mode,
				editorUrl: `${context.origin}${APP_META.editorPath}`,
				importUrlTemplate: `${context.origin}${APP_META.importPath}#resume=<base64url JSON>`,
				mcpUrl: `${context.origin}${APP_META.mcpPath}`,
				llmsTxt: `${context.origin}${APP_META.llmsPath}`,
				privacy: PRIVACY_NOTE,
			}),
	);
}
