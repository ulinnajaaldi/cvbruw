import { describe, expect, it } from "vitest";
import type { ResumeData, ResumeSection, TimelineItem } from "#/lib/types";
import { emptyResumeData } from "#/lib/types";
import type { ResumeOperation } from "./ops";
import {
	addItem,
	addSection,
	applyOperations,
	moveItem,
	moveSection,
	newResume,
	normalizeResume,
	outlineResume,
	ResumeOpError,
	removeItem,
	removeSection,
	updateBasics,
	updateItem,
	updateSection,
} from "./ops";

function entry(
	organization: string,
	role: string,
	highlights: string[] = ["Shipped a thing."],
): TimelineItem {
	return {
		organization,
		location: "Remote",
		dateStart: "Jan 2023",
		dateEnd: "Present",
		role,
		highlights,
	};
}

function fixture(): ResumeData {
	return {
		basics: {
			name: "Jane Doe",
			phone: "+1-555-019-8372",
			email: "jane@example.com",
			links: [
				{ label: "github.com/janedoe", url: "https://github.com/janedoe" },
			],
			location: "Berlin, Germany",
			title: "Senior Frontend Engineer",
			summary: "Frontend engineer with 8 years of experience.",
		},
		sections: [
			{
				id: "work",
				title: "Work Experience",
				type: "timeline",
				enabled: true,
				items: [
					entry("Acme", "Lead Engineer", [
						"Cut LCP by 40%.",
						"Mentored 4 engineers.",
					]),
					entry("Startup", "Engineer"),
				],
			},
			{
				id: "education",
				title: "Education & Training",
				type: "timeline",
				enabled: true,
				items: [entry("University", "BSc Computer Science", [])],
			},
			{
				id: "other",
				title: "Other",
				type: "freeform",
				enabled: false,
				items: [{ label: "Technical Skills", text: "TypeScript, React" }],
			},
		],
	};
}

function clone<T>(value: T): T {
	return structuredClone(value);
}

/** Narrows the section union for assertions that read timeline-only fields. */
function timelineItems(section: ResumeSection | undefined): TimelineItem[] {
	if (section?.type !== "timeline") {
		throw new Error("Expected a timeline section in the fixture");
	}
	return section.items;
}

/** A freeform-shaped item passed where a timeline item is expected. */
function wrongTimelineItem(): TimelineItem {
	return { label: "Skills", text: "TypeScript" } as unknown as TimelineItem;
}

/** Deliberately invalid section type from a client that bypassed the zod schema. */
function wrongSectionType(value: string): "timeline" {
	return value as "timeline";
}

function wrongEnabled(value: string): boolean {
	return value as unknown as boolean;
}

describe("ResumeOpError", () => {
	it("is an Error whose name marks it as an operation failure", () => {
		const error = new ResumeOpError('No section with id "x".');
		expect(error).toBeInstanceOf(Error);
		expect(error.name).toBe("ResumeOpError");
		expect(error.message).toContain("No section");
	});
});

describe("newResume", () => {
	it("mirrors emptyResumeData by default", () => {
		expect(newResume()).toEqual(emptyResumeData());
	});

	it("has the default work/education/other sections, all visible and empty", () => {
		const resume = newResume();
		expect(resume.sections.map((section) => section.id)).toEqual([
			"work",
			"education",
			"other",
		]);
		expect(resume.sections.map((section) => section.type)).toEqual([
			"timeline",
			"timeline",
			"freeform",
		]);
		expect(resume.sections.every((section) => section.enabled)).toBe(true);
		expect(resume.sections.every((section) => section.items.length === 0)).toBe(
			true,
		);
		expect(resume.basics).toMatchObject({
			name: "",
			phone: "",
			email: "",
			location: "",
			summary: "",
			links: [],
		});
		expect("title" in resume.basics).toBe(false);
	});

	it("fills the optional name and title", () => {
		const resume = newResume({ name: "Jane Doe", title: "Senior Engineer" });
		expect(resume.basics.name).toBe("Jane Doe");
		expect(resume.basics.title).toBe("Senior Engineer");
	});

	it("returns a fresh document on every call", () => {
		const first = newResume();
		first.basics.name = "Changed";
		first.sections.push({
			id: "extra",
			title: "Extra",
			type: "freeform",
			enabled: true,
			items: [],
		});
		expect(newResume().basics.name).toBe("");
		expect(newResume().sections).toHaveLength(3);
	});
});

describe("outlineResume", () => {
	it("counts sections, entries and highlights", () => {
		expect(outlineResume(fixture()).counts).toEqual({
			sections: 3,
			enabledSections: 2,
			items: 4,
			highlights: 3,
		});
	});

	it("summarizes basics and labels entries", () => {
		const outline = outlineResume(fixture());
		expect(outline.basics).toEqual({
			name: "Jane Doe",
			title: "Senior Frontend Engineer",
			email: "jane@example.com",
			phone: "+1-555-019-8372",
			location: "Berlin, Germany",
			linkCount: 1,
			summary: "Frontend engineer with 8 years of experience.",
		});
		const work = outline.sections[0];
		expect(work).toMatchObject({
			id: "work",
			title: "Work Experience",
			type: "timeline",
			enabled: true,
			itemCount: 2,
		});
		expect(work.items).toEqual([
			{ index: 0, label: "Lead Engineer @ Acme" },
			{ index: 1, label: "Engineer @ Startup" },
		]);
		const other = outline.sections[2];
		expect(other).toMatchObject({
			id: "other",
			type: "freeform",
			enabled: false,
			itemCount: 1,
		});
		expect(other.items[0]).toEqual({ index: 0, label: "Technical Skills" });
	});

	it("handles an unfilled resume", () => {
		const outline = outlineResume(newResume());
		expect(outline.basics.title).toBe("");
		expect(outline.counts).toEqual({
			sections: 3,
			enabledSections: 3,
			items: 0,
			highlights: 0,
		});
	});
});

describe("updateBasics", () => {
	it("merges only the provided fields", () => {
		const data = fixture();
		const next = updateBasics(data, {
			name: "Alex Doe",
			email: "alex@example.com",
		});
		expect(next.basics.name).toBe("Alex Doe");
		expect(next.basics.email).toBe("alex@example.com");
		expect(next.basics.phone).toBe(data.basics.phone);
		expect(next.basics.summary).toBe(data.basics.summary);
	});

	it("replaces the links array", () => {
		const next = updateBasics(fixture(), {
			links: [{ label: "jane.dev", url: "https://jane.dev" }],
		});
		expect(next.basics.links).toEqual([
			{ label: "jane.dev", url: "https://jane.dev" },
		]);
	});

	it("drops the optional title when it is patched to an empty string", () => {
		const next = updateBasics(fixture(), { title: "" });
		expect("title" in next.basics).toBe(false);
		expect(outlineResume(next).basics.title).toBe("");
	});

	it("does not mutate the input document", () => {
		const data = fixture();
		const before = clone(data);
		const next = updateBasics(data, {
			name: "Alex Doe",
			links: [{ label: "x", url: "https://x.dev" }],
		});
		expect(next).not.toBe(data);
		expect(next.basics).not.toBe(data.basics);
		expect(data).toEqual(before);
	});

	it("rejects a links value that is not an array", () => {
		expect(() =>
			updateBasics(fixture(), {
				links: "github.com/janedoe" as unknown as [],
			}),
		).toThrow(ResumeOpError);
	});
});

describe("addSection", () => {
	it("appends a timeline section with a slug id", () => {
		const next = addSection(fixture(), {
			title: "Side Projects",
			type: "timeline",
		});
		const added = next.sections[next.sections.length - 1];
		expect(added).toEqual({
			id: "side-projects",
			title: "Side Projects",
			type: "timeline",
			enabled: true,
			items: [],
		});
	});

	it("inserts at an explicit position and honors an explicit id", () => {
		const next = addSection(fixture(), {
			id: "skills",
			title: "Skills",
			type: "freeform",
			position: 0,
		});
		expect(next.sections[0].id).toBe("skills");
		expect(next.sections[0].type).toBe("freeform");
	});

	it("clamps the position into range", () => {
		const atStart = addSection(fixture(), {
			title: "Projects",
			type: "timeline",
			position: -4,
		});
		expect(atStart.sections[0].title).toBe("Projects");
		const atEnd = addSection(fixture(), {
			title: "Projects",
			type: "timeline",
			position: 99,
		});
		expect(atEnd.sections[atEnd.sections.length - 1].title).toBe("Projects");
	});

	it("suffixes -2, -3 when the slug already exists", () => {
		const once = addSection(fixture(), { title: "Other", type: "freeform" });
		expect(once.sections.map((section) => section.id)).toContain("other-2");
		const twice = addSection(once, { title: "Other", type: "freeform" });
		expect(twice.sections.map((section) => section.id)).toContain("other-3");
	});

	it("suffixes an explicit id on collision instead of duplicating it", () => {
		const next = addSection(fixture(), {
			id: "work",
			title: "More Work",
			type: "timeline",
		});
		const ids = next.sections.map((section) => section.id);
		expect(ids.filter((id) => id === "work")).toHaveLength(1);
		expect(ids).toContain("work-2");
	});

	it("rejects an empty title with an actionable message", () => {
		expect(() =>
			addSection(fixture(), { title: "  ", type: "timeline" }),
		).toThrow(/non-empty title/);
	});

	it("rejects an unknown section type", () => {
		expect(() =>
			addSection(fixture(), {
				title: "Grid",
				type: wrongSectionType("grid"),
			}),
		).toThrow(/must be "timeline" or "freeform"/);
	});

	it("does not mutate the input document", () => {
		const data = fixture();
		const before = clone(data);
		const next = addSection(data, { title: "Projects", type: "timeline" });
		expect(next.sections).not.toBe(data.sections);
		expect(data).toEqual(before);
	});
});

describe("updateSection", () => {
	it("renames a section without touching its entries", () => {
		const data = fixture();
		const next = updateSection(data, {
			sectionId: "work",
			title: "Experience",
		});
		const section = next.sections[0];
		expect(section.title).toBe("Experience");
		expect(section.items).toEqual(data.sections[0].items);
	});

	it("toggles visibility", () => {
		const next = updateSection(fixture(), {
			sectionId: "work",
			enabled: false,
		});
		expect(next.sections[0].enabled).toBe(false);
	});

	it("names the available ids when the section is unknown", () => {
		expect(() =>
			updateSection(fixture(), { sectionId: "nope", title: "X" }),
		).toThrow(/No section with id "nope"\. Available ids: .*"work"/);
	});

	it("rejects an empty title", () => {
		expect(() =>
			updateSection(fixture(), { sectionId: "work", title: " " }),
		).toThrow(/cannot be empty/);
	});

	it("rejects a non-boolean enabled value", () => {
		expect(() =>
			updateSection(fixture(), {
				sectionId: "work",
				enabled: wrongEnabled("yes"),
			}),
		).toThrow(/must be true .* or false/);
	});

	it("does not mutate the input document", () => {
		const data = fixture();
		const before = clone(data);
		updateSection(data, { sectionId: "work", title: "Experience" });
		expect(data).toEqual(before);
	});
});

describe("removeSection", () => {
	it("removes the section and keeps the rest", () => {
		const next = removeSection(fixture(), "education");
		expect(next.sections.map((section) => section.id)).toEqual([
			"work",
			"other",
		]);
	});

	it("throws for an unknown id", () => {
		expect(() => removeSection(fixture(), "missing")).toThrow(ResumeOpError);
	});

	it("does not mutate the input document", () => {
		const data = fixture();
		const before = clone(data);
		const next = removeSection(data, "work");
		expect(next).not.toBe(data);
		expect(data).toEqual(before);
	});
});

describe("moveSection", () => {
	it("moves a section to a new position", () => {
		const next = moveSection(fixture(), { sectionId: "other", position: 0 });
		expect(next.sections.map((section) => section.id)).toEqual([
			"other",
			"work",
			"education",
		]);
	});

	it("clamps the target position", () => {
		const toEnd = moveSection(fixture(), { sectionId: "work", position: 99 });
		expect(toEnd.sections.map((section) => section.id)).toEqual([
			"education",
			"other",
			"work",
		]);
		const toStart = moveSection(fixture(), {
			sectionId: "other",
			position: -3,
		});
		expect(toStart.sections[0].id).toBe("other");
	});

	it("does not mutate the input document", () => {
		const data = fixture();
		const before = clone(data);
		moveSection(data, { sectionId: "work", position: 2 });
		expect(data).toEqual(before);
	});
});

describe("addItem", () => {
	it("appends a timeline item and fills missing optional fields", () => {
		const next = addItem(fixture(), {
			sectionId: "education",
			item: {
				organization: "Bootcamp",
				role: "Certificate",
				dateStart: "2024",
				dateEnd: "2025",
				highlights: ["Completed the program."],
			},
		});
		expect(next.sections[1].items).toHaveLength(2);
		expect(next.sections[1].items[1]).toEqual({
			organization: "Bootcamp",
			location: "",
			role: "Certificate",
			dateStart: "2024",
			dateEnd: "2025",
			highlights: ["Completed the program."],
		});
	});

	it("inserts at an explicit index", () => {
		const next = addItem(fixture(), {
			sectionId: "work",
			index: 0,
			item: entry("Newest", "Staff Engineer", []),
		});
		const items = timelineItems(next.sections[0]);
		expect(items[0].organization).toBe("Newest");
		expect(items[1].organization).toBe("Acme");
	});

	it("appends a freeform item", () => {
		const next = addItem(fixture(), {
			sectionId: "other",
			item: { label: "Languages", text: "English, German" },
		});
		expect(next.sections[2].items).toHaveLength(2);
		expect(next.sections[2].items[1]).toEqual({
			label: "Languages",
			text: "English, German",
		});
	});

	it("rejects a freeform item on a timeline section", () => {
		expect(() =>
			addItem(fixture(), { sectionId: "work", item: wrongTimelineItem() }),
		).toThrow(/timeline section/);
	});

	it("rejects incomplete timeline items", () => {
		expect(() =>
			addItem(fixture(), {
				sectionId: "work",
				item: { organization: "Acme" } as TimelineItem,
			}),
		).toThrow(/missing role, dateStart, dateEnd, highlights/);
	});

	it("rejects missing freeform fields", () => {
		expect(() =>
			addItem(fixture(), {
				sectionId: "other",
				item: { label: "Only label" } as unknown as TimelineItem,
			}),
		).toThrow(/missing text/);
	});

	it("rejects a non-object item and a non-array highlights value", () => {
		expect(() =>
			addItem(fixture(), {
				sectionId: "work",
				item: "Lead Engineer" as unknown as TimelineItem,
			}),
		).toThrow(/must be an object/);
		expect(() =>
			addItem(fixture(), {
				sectionId: "work",
				item: {
					organization: "Acme",
					role: "Lead",
					dateStart: "2023",
					dateEnd: "2024",
					highlights: "Shipped",
				} as unknown as TimelineItem,
			}),
		).toThrow(/array of strings/);
	});

	it("rejects an insert index outside 0..itemCount", () => {
		expect(() =>
			addItem(fixture(), {
				sectionId: "work",
				index: 9,
				item: entry("Acme", "Lead", []),
			}),
		).toThrow(/out of range.*use 0\.\.2/);
	});

	it("does not mutate the input document", () => {
		const data = fixture();
		const before = clone(data);
		addItem(data, { sectionId: "work", item: entry("New", "Role", []) });
		expect(data).toEqual(before);
	});
});

describe("updateItem", () => {
	it("merges a patch instead of replacing the entry", () => {
		const next = updateItem(fixture(), {
			sectionId: "work",
			index: 0,
			patch: { role: "Staff Engineer" },
		});
		const item = timelineItems(next.sections[0])[0];
		expect(item.role).toBe("Staff Engineer");
		expect(item.organization).toBe("Acme");
		expect(item.highlights).toHaveLength(2);
	});

	it("replaces highlights wholesale", () => {
		const next = updateItem(fixture(), {
			sectionId: "work",
			index: 1,
			patch: { highlights: ["One new bullet."] },
		});
		expect(timelineItems(next.sections[0])[1].highlights).toEqual([
			"One new bullet.",
		]);
	});

	it("accepts a full item as the patch, like the tool schema does", () => {
		const next = updateItem(fixture(), {
			sectionId: "work",
			index: 0,
			patch: entry("Acme", "Engineering Manager", ["Led the team."]),
		});
		expect(next.sections[0].items[0]).toMatchObject({
			organization: "Acme",
			role: "Engineering Manager",
			highlights: ["Led the team."],
		});
	});

	it("patches freeform items", () => {
		const next = updateItem(fixture(), {
			sectionId: "other",
			index: 0,
			patch: { text: "TypeScript, React, Node.js" },
		});
		expect(next.sections[2].items[0]).toEqual({
			label: "Technical Skills",
			text: "TypeScript, React, Node.js",
		});
	});

	it("rejects fields that do not belong to the item type", () => {
		expect(() =>
			updateItem(fixture(), {
				sectionId: "work",
				index: 0,
				patch: { label: "Skills" },
			}),
		).toThrow(/field "label" is not valid/);
		expect(() =>
			updateItem(fixture(), {
				sectionId: "other",
				index: 0,
				patch: { organization: "Acme" },
			}),
		).toThrow(/Valid fields: label, text/);
	});

	it("rejects an entry index outside the section", () => {
		expect(() =>
			updateItem(fixture(), {
				sectionId: "work",
				index: 5,
				patch: { role: "X" },
			}),
		).toThrow(/Entry index 5 is out of range .*valid indexes are 0\.\.1/);
	});

	it("does not mutate the input document", () => {
		const data = fixture();
		const before = clone(data);
		const next = updateItem(data, {
			sectionId: "work",
			index: 0,
			patch: { role: "Staff Engineer" },
		});
		expect(next.sections[0].items[0]).not.toBe(data.sections[0].items[0]);
		expect(data).toEqual(before);
	});
});

describe("removeItem", () => {
	it("removes one entry", () => {
		const next = removeItem(fixture(), { sectionId: "work", index: 0 });
		expect(next.sections[0].items).toHaveLength(1);
		expect(timelineItems(next.sections[0])[0].organization).toBe("Startup");
	});

	it("rejects an out-of-range index", () => {
		expect(() =>
			removeItem(fixture(), { sectionId: "other", index: 2 }),
		).toThrow(/out of range/);
	});

	it("does not mutate the input document", () => {
		const data = fixture();
		const before = clone(data);
		removeItem(data, { sectionId: "work", index: 1 });
		expect(data).toEqual(before);
	});
});

describe("moveItem", () => {
	it("reorders entries inside a section", () => {
		const next = moveItem(fixture(), {
			sectionId: "work",
			from: 0,
			to: 1,
		});
		expect(
			timelineItems(next.sections[0]).map((item) => item.organization),
		).toEqual(["Startup", "Acme"]);
	});

	it("clamps the target position", () => {
		const next = moveItem(fixture(), {
			sectionId: "work",
			from: 0,
			to: 99,
		});
		expect(
			timelineItems(next.sections[0]).map((item) => item.organization),
		).toEqual(["Startup", "Acme"]);
	});

	it("rejects a missing source entry", () => {
		expect(() =>
			moveItem(fixture(), { sectionId: "work", from: 7, to: 0 }),
		).toThrow(/Entry index 7 is out of range/);
	});

	it("does not mutate the input document", () => {
		const data = fixture();
		const before = clone(data);
		moveItem(data, { sectionId: "work", from: 1, to: 0 });
		expect(data).toEqual(before);
	});
});

describe("applyOperations", () => {
	it("applies operations in order and logs one line per operation", () => {
		const data = fixture();
		const before = clone(data);
		const result = applyOperations(data, [
			{ op: "update_basics", patch: { name: "Alex Doe" } },
			{ op: "add_section", title: "Projects", type: "timeline" },
			{
				op: "add_item",
				sectionId: "projects",
				item: {
					organization: "Side Project",
					role: "Author",
					dateStart: "2024",
					dateEnd: "2025",
					highlights: ["Built a thing."],
				},
			},
			{ op: "move_section", sectionId: "projects", position: 1 },
		]);
		expect(result.data.basics.name).toBe("Alex Doe");
		expect(result.data.sections.map((section) => section.id)).toEqual([
			"work",
			"projects",
			"education",
			"other",
		]);
		expect(result.data.sections[1].items).toHaveLength(1);
		expect(result.log).toHaveLength(4);
		expect(result.log[0]).toContain("update_basics");
		expect(result.log[1]).toContain('added "Projects"');
		expect(result.log[2]).toContain("add_item");
		expect(result.log[3]).toContain("move_section");
		expect(data).toEqual(before);
	});

	it("returns an untouched copy for an empty batch", () => {
		const data = fixture();
		const result = applyOperations(data, []);
		expect(result.log).toEqual([]);
		expect(result.data).toEqual(data);
		expect(result.data).not.toBe(data);
	});

	it("fails the whole batch at the first invalid operation", () => {
		const data = fixture();
		const before = clone(data);
		expect(() =>
			applyOperations(data, [
				{ op: "update_basics", patch: { name: "Alex Doe" } },
				{ op: "remove_section", sectionId: "nope" },
			]),
		).toThrow(
			/Operation 2 \(remove_section\) failed: No section with id "nope"/,
		);
		expect(data).toEqual(before);
	});

	it("reports unknown operation names", () => {
		expect(() =>
			applyOperations(fixture(), [
				{ op: "rename_everything" } as unknown as ResumeOperation,
			]),
		).toThrow(/Unknown operation "rename_everything"/);
	});

	it("rejects a non-array operations value", () => {
		expect(() =>
			applyOperations(
				fixture(),
				"not-operations" as unknown as ResumeOperation[],
			),
		).toThrow(ResumeOpError);
	});
});

describe("normalizeResume", () => {
	it("normalizes a valid object with no warnings", () => {
		const result = normalizeResume(fixture());
		expect(result).toEqual({ ok: true, data: fixture(), warnings: [] });
	});

	it("accepts a JSON string", () => {
		const result = normalizeResume(JSON.stringify(fixture()));
		expect(result.ok).toBe(true);
		if (!result.ok) return;
		expect(result.data).toEqual(fixture());
	});

	it("keeps legacy sections visible when enabled is missing", () => {
		const legacy = {
			basics: {
				name: "Jane Doe",
				phone: "",
				email: "",
				links: [],
				location: "",
				summary: "",
			},
			sections: [
				{ id: "work", title: "Work", type: "timeline", items: [] },
				{ id: "skills", title: "Skills", type: "freeform", items: [] },
			],
		};
		const result = normalizeResume(legacy);
		expect(result.ok).toBe(true);
		if (!result.ok) return;
		expect(result.data.sections.map((section) => section.enabled)).toEqual([
			true,
			true,
		]);
		expect(result.warnings).toEqual([]);
	});

	it("warns about dropped sections", () => {
		const result = normalizeResume({
			basics: {
				name: "Jane Doe",
				phone: "",
				email: "",
				links: [],
				location: "",
				summary: "",
			},
			sections: [
				{ id: "work", title: "Work", type: "timeline", items: [] },
				{ id: "grid", title: "Grid", type: "grid" },
			],
		});
		expect(result.ok).toBe(true);
		if (!result.ok) return;
		expect(result.data.sections).toHaveLength(1);
		expect(result.warnings.join(" ")).toMatch(/Dropped 1 section/);
	});

	it("warns about renamed duplicate ids", () => {
		const result = normalizeResume({
			basics: {
				name: "Jane Doe",
				phone: "",
				email: "",
				links: [],
				location: "",
				summary: "",
			},
			sections: [
				{ id: "work", title: "Work", type: "timeline", items: [] },
				{ id: "work", title: "Work (2)", type: "timeline", items: [] },
			],
		});
		expect(result.ok).toBe(true);
		if (!result.ok) return;
		expect(result.data.sections.map((section) => section.id)).toEqual([
			"work",
			"work-2",
		]);
		expect(result.warnings.join(" ")).toContain(
			'Duplicate section id "work" was renamed to "work-2"',
		);
	});

	it("rejects non-object input", () => {
		for (const value of [42, null, true]) {
			const result = normalizeResume(value);
			expect(result.ok).toBe(false);
			if (result.ok) continue;
			expect(result.error).toMatch(/resume JSON object/);
		}
	});

	it("rejects a JSON string that is not valid JSON", () => {
		const result = normalizeResume("{not json");
		expect(result).toEqual({
			ok: false,
			error: "This file is not valid JSON.",
		});
	});

	it("rejects JSON that does not look like a resume", () => {
		const result = normalizeResume({ hello: "world" });
		expect(result.ok).toBe(false);
	});
});
