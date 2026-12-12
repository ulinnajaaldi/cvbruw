/**
 * Zod schemas for the cvbruw resume document, mirrored from #/lib/types.
 *
 * Two audiences read these definitions:
 * - the MCP SDK, which validates every tool call against them;
 * - an AI agent, which reads each `.describe(...)` text to decide what to put
 *   in the field. Keep descriptions concrete: examples, allowed values, units.
 *
 * The inferred output types are asserted against #/lib/types at the bottom of
 * this file, so schema drift fails the type check instead of surprising callers.
 */
import * as z from "zod/v4";
import type {
	FreeformItem,
	FreeformSection,
	ResumeBasics,
	ResumeData,
	ResumeLink,
	ResumeSection,
	TimelineItem,
	TimelineSection,
} from "#/lib/types";

/** One profile link in the resume header. */
export const resumeLinkSchema = z.object({
	label: z
		.string()
		.describe(
			'Readable text for the link, e.g. "linkedin.com/in/janedoe" or "github.com/janedoe". The PDF prints this text, not the URL.',
		),
	url: z
		.string()
		.describe(
			'Full URL including the scheme, e.g. "https://linkedin.com/in/janedoe". Used by the editor when the link is opened; text without a scheme is accepted but not clickable.',
		),
});

/** Resume header: contact details plus the optional headline and summary. */
export const resumeBasicsSchema = z.object({
	name: z
		.string()
		.describe(
			'Full name of the candidate, e.g. "Jane Doe". Use "" while the name is still unknown - never null.',
		),
	phone: z
		.string()
		.describe(
			'Phone number as free text, e.g. "+1-555-019-8372" or "+62 812 0000 0000". Use "" when unknown - never null.',
		),
	email: z
		.string()
		.describe(
			'Email address, e.g. "jane@example.com". Use "" when unknown - never null.',
		),
	links: z
		.array(resumeLinkSchema)
		.describe(
			"Profile links (LinkedIn, GitHub, portfolio). Display order is preserved; [] when there are none.",
		),
	location: z
		.string()
		.describe(
			'City, region and country as free text, e.g. "Berlin, Germany" or "Remote". Use "" when unknown - never null.',
		),
	title: z
		.string()
		.optional()
		.describe(
			'Optional headline under the name, e.g. "Senior Frontend Engineer". Omit the field entirely when unused; the PDF template does not print it yet.',
		),
	summary: z
		.string()
		.describe(
			'Professional summary in plain text, usually 2-5 sentences: seniority, domain and 1-2 quantified strengths. Use "" when the candidate has no summary yet.',
		),
});

/** One dated entry: a job, degree, project or any other timeline row. */
export const timelineItemSchema = z.object({
	organization: z
		.string()
		.describe(
			'Employer, school or project name, e.g. "Acme Corp" or "University of Technology".',
		),
	location: z
		.string()
		.optional()
		.describe(
			'Optional place for this entry, e.g. "Remote" or "Austin, TX". Omit it when unknown.',
		),
	dateStart: z
		.string()
		.describe(
			'Start date as ISO-ish free text, e.g. "Jan 2023" or "2023-01". Required even for short entries.',
		),
	dateEnd: z
		.string()
		.describe(
			'End date as ISO-ish free text, e.g. "Dec 2024" or "2024-12"; use "Present" for a current role.',
		),
	role: z
		.string()
		.describe(
			'Job title, degree or role, e.g. "Lead Mobile Engineer" or "BSc Computer Science".',
		),
	highlights: z
		.array(z.string())
		.describe(
			'Achievement bullets, one achievement per string. Prefer quantified outcomes ("Cut crash rate from 5% to 0.2%") over duty descriptions. [] while nothing is known yet.',
		),
});

/** One freeform entry: a short label plus a block of text. */
export const freeformItemSchema = z.object({
	label: z
		.string()
		.describe(
			'Short label for the entry, e.g. "Technical Skills", "Languages" or "Awards".',
		),
	text: z
		.string()
		.describe(
			"Body of the entry, e.g. a comma-separated skills list or 1-2 sentences of prose.",
		),
});

/** A section of dated entries (jobs, education, projects). */
export const timelineSectionSchema = z.object({
	id: z
		.string()
		.describe(
			'Stable identifier used by every section-level tool, e.g. "work". Lowercase slug, unique inside the document.',
		),
	title: z
		.string()
		.describe('Heading printed on the resume, e.g. "Work Experience".'),
	type: z
		.literal("timeline")
		.describe(
			'Section kind. "timeline" sections hold dated entries with organization/role/dates/highlights.',
		),
	enabled: z
		.boolean()
		.describe(
			"false hides the section from the preview and the PDF while keeping its data; true shows it.",
		),
	items: z
		.array(timelineItemSchema)
		.describe(
			"Dated entries in display order (usually newest first). [] is allowed.",
		),
});

/** A section of label/text entries (skills, awards, short prose). */
export const freeformSectionSchema = z.object({
	id: z
		.string()
		.describe(
			'Stable identifier used by every section-level tool, e.g. "skills". Lowercase slug, unique inside the document.',
		),
	title: z
		.string()
		.describe('Heading printed on the resume, e.g. "Skills" or "Awards".'),
	type: z
		.literal("freeform")
		.describe(
			'Section kind. "freeform" sections hold label/text entries such as skills lists or awards.',
		),
	enabled: z
		.boolean()
		.describe(
			"false hides the section from the preview and the PDF while keeping its data; true shows it.",
		),
	items: z
		.array(freeformItemSchema)
		.describe("Label/text entries in display order. [] is allowed."),
});

/** A resume section discriminated by `type`. */
export const resumeSectionSchema = z.discriminatedUnion("type", [
	timelineSectionSchema,
	freeformSectionSchema,
]);

/** A complete cvbruw resume: header basics plus ordered sections. */
export const resumeSchema = z
	.object({
		basics: resumeBasicsSchema.describe(
			"Header block: name, contact details, links and the optional headline and summary.",
		),
		sections: z
			.array(resumeSectionSchema)
			.describe(
				"Ordered resume sections; the order here is the printed order. Only sections with enabled=true are rendered. [] is valid JSON but a resume without sections is not useful.",
			),
	})
	.describe(
		"A complete cvbruw resume document: header basics plus an ordered list of timeline and freeform sections.",
	);

/** JSON Schema (draft 2020-12) for ResumeData, for tools/llms readers. */
export const resumeJsonSchema: Record<string, unknown> = z.toJSONSchema(
	resumeSchema,
	{ target: "draft-2020-12" },
);

/** Bump when the document shape changes in a way agents must notice. */
export const RESUME_SCHEMA_VERSION = 1;

const CONTRACT_SUMMARY_LINES = [
	"cvbruw resume JSON - { basics, sections }.",
	'- basics.name: string - full name, e.g. "Jane Doe"; "" when unknown.',
	'- basics.phone: string - free-text phone number; "" when unknown.',
	'- basics.email: string - email address; "" when unknown.',
	"- basics.links: { label: string; url: string }[] - profiles; label is the printed text; [] when none.",
	'- basics.location: string - city/region/country, e.g. "Berlin, Germany".',
	"- basics.title: string (optional) - headline under the name; not printed in the PDF yet.",
	"- basics.summary: string - 2-5 sentence professional summary.",
	"- sections: array - ordered sections; each { id: string, title: string, type, enabled: boolean, items: array }.",
	'- sections[].id: string - stable slug used by every section-level tool, e.g. "work".',
	"- sections[].title: string - printed heading.",
	'- sections[].type: "timeline" | "freeform" - timeline = dated entries, freeform = label/text entries.',
	"- sections[].enabled: boolean - false hides the section from preview/PDF but keeps its data.",
	"- timeline items: { organization, location?, dateStart, dateEnd, role, highlights: string[] } - one entry per job, degree or project; one achievement per highlight string.",
	"- freeform items: { label, text } - one entry per skill group, award or short paragraph.",
	'All strings are required except basics.title and timeline item location; use "" rather than null.',
].join("\n");

/** Short plain-text bullet list of the document fields (for a resource / llms.txt). */
export function contractSummary(): string {
	return CONTRACT_SUMMARY_LINES;
}

/**
 * Compile-time guards, never used at runtime: each schema's inferred output
 * must stay assignable to the matching #/lib/types contract. Exported so the
 * declaration is used and the drift check fails the build, not a tool call.
 */
export const resumeSchemaTypeChecks: {
	link: z.ZodType<ResumeLink>;
	basics: z.ZodType<ResumeBasics>;
	timelineItem: z.ZodType<TimelineItem>;
	freeformItem: z.ZodType<FreeformItem>;
	timelineSection: z.ZodType<TimelineSection>;
	freeformSection: z.ZodType<FreeformSection>;
	section: z.ZodType<ResumeSection>;
	resume: z.ZodType<ResumeData>;
} = {
	link: resumeLinkSchema,
	basics: resumeBasicsSchema,
	timelineItem: timelineItemSchema,
	freeformItem: freeformItemSchema,
	timelineSection: timelineSectionSchema,
	freeformSection: freeformSectionSchema,
	section: resumeSectionSchema,
	resume: resumeSchema,
};
