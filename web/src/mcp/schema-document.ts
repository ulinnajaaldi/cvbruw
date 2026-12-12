import { RESUME_SCHEMA_VERSION, resumeJsonSchema } from "./schema";

/**
 * The published JSON Schema document (web/public/schema.json). Kept in one
 * place so the generator script and the drift test cannot disagree.
 */
export function buildSchemaDocument(): Record<string, unknown> {
	return {
		$schema: "https://json-schema.org/draft/2020-12/schema",
		$id: "https://cvbrew.potaru.tech/schema.json",
		title: "cvbruw resume",
		description: `Resume document consumed by the cvbruw editor, PDF template and MCP server. Schema version ${RESUME_SCHEMA_VERSION}.`,
		...resumeJsonSchema,
	};
}

export function serializeSchemaDocument(): string {
	// Tab indentation matches the repo's biome config so the generated file is
	// lint-clean without a post-processing step.
	return `${JSON.stringify(buildSchemaDocument(), null, "\t")}\n`;
}
