import { describe, expect, it } from "vitest";
import * as z from "zod/v4";
import sampleResume from "#/lib/sample-resume-data.json";
import type { ResumeData, ResumeSection } from "#/lib/types";
import {
	contractSummary,
	freeformSectionSchema,
	RESUME_SCHEMA_VERSION,
	resumeBasicsSchema,
	resumeJsonSchema,
	resumeLinkSchema,
	resumeSchema,
	resumeSectionSchema,
	timelineItemSchema,
	timelineSectionSchema,
} from "./schema";

type JsonSchemaNode = Record<string, unknown>;

/** Minimal valid document: optional title and item location are omitted on purpose. */
function minimalResume() {
	return {
		basics: {
			name: "Jane Doe",
			phone: "",
			email: "jane@example.com",
			links: [],
			location: "",
			summary: "",
		},
		sections: [
			{
				id: "work",
				title: "Work Experience",
				type: "timeline",
				enabled: true,
				items: [
					{
						organization: "Acme",
						role: "Lead Engineer",
						dateStart: "Jan 2023",
						dateEnd: "Present",
						highlights: ["Cut LCP by 40%."],
					},
				],
			},
		],
	};
}

function withFirstSection(patch: Record<string, unknown>) {
	const doc = minimalResume();
	return {
		...doc,
		sections: [{ ...doc.sections[0], ...patch }],
	};
}

function resumeSchemaNode(): JsonSchemaNode {
	return resumeJsonSchema as JsonSchemaNode;
}

/** All `properties` entries (and union branches) must carry a .describe(...) text. */
function collectMissingDescriptions(
	node: unknown,
	path: string,
	missing: string[],
	defs: JsonSchemaNode,
): void {
	if (!node || typeof node !== "object" || Array.isArray(node)) return;
	const schema = node as JsonSchemaNode;

	if (typeof schema.$ref === "string") {
		const name = schema.$ref.replace("#/$defs/", "");
		collectMissingDescriptions(defs[name], path, missing, defs);
		return;
	}

	const properties = schema.properties;
	if (
		properties &&
		typeof properties === "object" &&
		!Array.isArray(properties)
	) {
		for (const [key, value] of Object.entries(properties as JsonSchemaNode)) {
			const child = (value ?? {}) as JsonSchemaNode;
			if (typeof child.description !== "string" || child.description === "") {
				missing.push(`${path}.${key}`);
			}
			collectMissingDescriptions(child, `${path}.${key}`, missing, defs);
		}
	}

	if (schema.items) {
		collectMissingDescriptions(schema.items, `${path}[]`, missing, defs);
	}

	for (const keyword of ["oneOf", "anyOf", "allOf"]) {
		const branches = schema[keyword];
		if (!Array.isArray(branches)) continue;
		branches.forEach((branch, index) => {
			collectMissingDescriptions(
				branch,
				`${path}<${keyword}:${index}>`,
				missing,
				defs,
			);
		});
	}
}

describe("resumeSchema", () => {
	it("accepts the sample resume and keeps it unchanged", () => {
		const parsed = resumeSchema.safeParse(sampleResume);
		expect(parsed.success).toBe(true);
		if (!parsed.success) return;
		const data: ResumeData = parsed.data;
		expect(data).toEqual(sampleResume);
	});

	it("accepts a document without the optional title and item location", () => {
		expect(resumeSchema.safeParse(minimalResume()).success).toBe(true);
	});

	it("rejects an unknown section type", () => {
		const result = resumeSchema.safeParse(withFirstSection({ type: "grid" }));
		expect(result.success).toBe(false);
	});

	it("rejects a non-boolean enabled flag", () => {
		const result = resumeSchema.safeParse(withFirstSection({ enabled: "yes" }));
		expect(result.success).toBe(false);
	});

	it("rejects a freeform item inside a timeline section", () => {
		const result = resumeSchema.safeParse(
			withFirstSection({ items: [{ label: "Skills", text: "TypeScript" }] }),
		);
		expect(result.success).toBe(false);
	});

	it("rejects a timeline item inside a freeform section", () => {
		const result = resumeSchema.safeParse({
			...minimalResume(),
			sections: [
				{
					id: "skills",
					title: "Skills",
					type: "freeform",
					enabled: true,
					items: [{ organization: "Acme", role: "Lead" }],
				},
			],
		});
		expect(result.success).toBe(false);
	});

	it("rejects missing required basics fields", () => {
		const result = resumeSchema.safeParse({
			basics: { phone: "", email: "", links: [], location: "", summary: "" },
			sections: [],
		});
		expect(result.success).toBe(false);
	});

	it("rejects sections that are not an array", () => {
		const result = resumeSchema.safeParse({
			basics: minimalResume().basics,
			sections: "none",
		});
		expect(result.success).toBe(false);
	});

	it("works as a nested MCP-style tool input schema", () => {
		const toolInput = z.object({ resume: resumeSchema });
		expect(toolInput.safeParse({ resume: sampleResume }).success).toBe(true);
		expect(toolInput.safeParse({ resume: { basics: {} } }).success).toBe(false);
	});

	it("supports partial basics patches for update tools", () => {
		const patch = resumeBasicsSchema.partial();
		expect(patch.safeParse({ name: "Jane Doe" }).success).toBe(true);
		expect(patch.safeParse({ links: [] }).success).toBe(true);
		expect(patch.safeParse({ name: 42 }).success).toBe(false);
	});
});

describe("individual schemas", () => {
	it("requires both link fields", () => {
		expect(
			resumeLinkSchema.safeParse({ label: "github.com/jane" }).success,
		).toBe(false);
		expect(
			resumeLinkSchema.safeParse({
				label: "github.com/jane",
				url: "https://github.com/jane",
			}).success,
		).toBe(true);
	});

	it("requires highlights to be a string array", () => {
		const item = {
			organization: "Acme",
			role: "Lead Engineer",
			dateStart: "Jan 2023",
			dateEnd: "Present",
			highlights: "Cut LCP by 40%.",
		};
		expect(timelineItemSchema.safeParse(item).success).toBe(false);
		expect(
			timelineItemSchema.safeParse({ ...item, highlights: [] }).success,
		).toBe(true);
	});

	it("discriminates sections by type", () => {
		const timeline = {
			id: "work",
			title: "Work Experience",
			type: "timeline",
			enabled: true,
			items: [],
		};
		const freeform = {
			id: "skills",
			title: "Skills",
			type: "freeform",
			enabled: false,
			items: [{ label: "Languages", text: "TypeScript" }],
		};
		expect(timelineSectionSchema.safeParse(timeline).success).toBe(true);
		expect(freeformSectionSchema.safeParse(freeform).success).toBe(true);
		expect(resumeSectionSchema.safeParse(timeline).success).toBe(true);
		expect(resumeSectionSchema.safeParse(freeform).success).toBe(true);
		const section: ResumeSection = resumeSectionSchema.parse(freeform);
		expect(section.type).toBe("freeform");
	});
});

describe("resumeJsonSchema", () => {
	it("is a draft 2020-12 object schema with basics and sections", () => {
		const schema = resumeSchemaNode();
		expect(schema.$schema).toBe("https://json-schema.org/draft/2020-12/schema");
		expect(schema.type).toBe("object");
		expect(schema.additionalProperties).toBe(false);
		const properties = schema.properties as JsonSchemaNode;
		expect(Object.keys(properties).sort()).toEqual(["basics", "sections"]);
		expect(schema.required).toEqual(["basics", "sections"]);
	});

	it("describes every field for the agent reading the tool schemas", () => {
		const missing: string[] = [];
		const defs = (resumeSchemaNode().$defs ?? {}) as JsonSchemaNode;
		collectMissingDescriptions(resumeSchemaNode(), "resume", missing, defs);
		expect(missing).toEqual([]);
	});

	it("documents the enum-ish section type on both branches", () => {
		const properties = resumeSchemaNode().properties as JsonSchemaNode;
		const sections = properties.sections as JsonSchemaNode;
		const items = sections.items as JsonSchemaNode;
		const branches = items.oneOf as JsonSchemaNode[];
		const consts = branches.map((branch) => {
			const branchProperties = branch.properties as JsonSchemaNode;
			return (branchProperties.type as JsonSchemaNode).const;
		});
		expect(consts.sort()).toEqual(["freeform", "timeline"]);
	});
});

describe("contract helpers", () => {
	it("pins the schema version", () => {
		expect(RESUME_SCHEMA_VERSION).toBe(1);
	});

	it("returns a short plain-text field list", () => {
		const summary = contractSummary();
		expect(typeof summary).toBe("string");
		expect(summary).toContain("basics.summary");
		expect(summary).toContain("sections[].id");
		expect(summary).toContain("highlights");
		const bullets = summary.split("\n").filter((line) => line.startsWith("- "));
		expect(bullets.length).toBeGreaterThanOrEqual(10);
	});
});
