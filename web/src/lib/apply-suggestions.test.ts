import { describe, expect, it } from "vitest";
import type { AISuggestion } from "./ai-suggestions";
import { normalizeSuggestions } from "./ai-suggestions";
import { applySuggestions } from "./apply-suggestions";
import type { ResumeData } from "./types";

function fixture(): ResumeData {
	return {
		basics: {
			name: "Aldilla Ulinnaja",
			phone: "+62 812 0000 0000",
			email: "aldilla@example.com",
			links: [
				{
					label: "linkedin.com/in/aldilla",
					url: "https://linkedin.com/in/aldilla",
				},
			],
			location: "Jakarta, Indonesia",
			summary: "Backend engineer focused on reliable systems.",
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
						location: "Jakarta",
						dateStart: "Jan 2022",
						dateEnd: "Present",
						role: "Engineer",
						highlights: ["Shipped things.", "Reduced latency."],
					},
				],
			},
			{
				id: "other",
				title: "Other",
				type: "freeform",
				enabled: true,
				items: [{ label: "Languages", text: "Indonesian, English" }],
			},
		],
	};
}

function suggestion(overrides: Partial<AISuggestion>): AISuggestion {
	return {
		id: "s1",
		field: "summary",
		currentValue: "",
		suggestedValue: "New value",
		reason: "Because",
		...overrides,
	};
}

describe("applySuggestions", () => {
	it("replaces a basics summary", () => {
		const result = applySuggestions(fixture(), [
			suggestion({
				field: "summary",
				currentValue: "Backend engineer focused on reliable systems.",
				suggestedValue: "Backend engineer scaling reliable payments systems.",
			}),
		]);

		expect(result.applied).toBe(1);
		expect(result.skipped).toEqual([]);
		expect(result.data.basics.summary).toBe(
			"Backend engineer scaling reliable payments systems.",
		);
	});

	it("replaces a basics name", () => {
		const result = applySuggestions(fixture(), [
			suggestion({ field: "name", suggestedValue: "Aldilla U." }),
		]);

		expect(result.applied).toBe(1);
		expect(result.data.basics.name).toBe("Aldilla U.");
	});

	it("replaces a timeline role", () => {
		const result = applySuggestions(fixture(), [
			suggestion({
				sectionId: "work",
				itemId: 0,
				field: "role",
				suggestedValue: "Senior Engineer",
			}),
		]);

		expect(result.applied).toBe(1);
		const section = result.data.sections[0];
		expect(section.type).toBe("timeline");
		if (section.type === "timeline") {
			expect(section.items[0].role).toBe("Senior Engineer");
		}
	});

	it("replaces a highlight by highlightIndex", () => {
		const result = applySuggestions(fixture(), [
			suggestion({
				sectionId: "work",
				itemId: 0,
				field: "highlights",
				highlightIndex: 1,
				currentValue: "does-not-matter",
				suggestedValue: "Cut p99 latency 40%.",
			}),
		]);

		expect(result.applied).toBe(1);
		const section = result.data.sections[0];
		if (section.type === "timeline") {
			expect(section.items[0].highlights).toEqual([
				"Shipped things.",
				"Cut p99 latency 40%.",
			]);
		}
	});

	it("replaces a highlight by currentValue", () => {
		const result = applySuggestions(fixture(), [
			suggestion({
				sectionId: "work",
				itemId: 0,
				field: "highlights",
				currentValue: "Shipped things.",
				suggestedValue: "Shipped 12 features to 40k users.",
			}),
		]);

		expect(result.applied).toBe(1);
		const section = result.data.sections[0];
		if (section.type === "timeline") {
			expect(section.items[0].highlights[0]).toBe(
				"Shipped 12 features to 40k users.",
			);
			expect(section.items[0].highlights[1]).toBe("Reduced latency.");
		}
	});

	it("appends a new highlight when action is append", () => {
		const result = applySuggestions(fixture(), [
			suggestion({
				sectionId: "work",
				itemId: 0,
				field: "highlights",
				action: "append",
				currentValue: "",
				suggestedValue: "Mentored 3 engineers.",
			}),
		]);

		expect(result.applied).toBe(1);
		const section = result.data.sections[0];
		if (section.type === "timeline") {
			expect(section.items[0].highlights).toEqual([
				"Shipped things.",
				"Reduced latency.",
				"Mentored 3 engineers.",
			]);
		}
	});

	it("replaces freeform text", () => {
		const result = applySuggestions(fixture(), [
			suggestion({
				sectionId: "other",
				itemId: 0,
				field: "text",
				suggestedValue: "Indonesian (native), English (fluent)",
			}),
		]);

		expect(result.applied).toBe(1);
		const section = result.data.sections[1];
		if (section.type === "freeform") {
			expect(section.items[0].text).toBe(
				"Indonesian (native), English (fluent)",
			);
		}
	});

	it("replaces a freeform label", () => {
		const result = applySuggestions(fixture(), [
			suggestion({
				sectionId: "other",
				itemId: 0,
				field: "label",
				suggestedValue: "Spoken Languages",
			}),
		]);

		expect(result.applied).toBe(1);
		const section = result.data.sections[1];
		if (section.type === "freeform") {
			expect(section.items[0].label).toBe("Spoken Languages");
		}
	});

	it("skips a missing section", () => {
		const result = applySuggestions(fixture(), [
			suggestion({
				sectionId: "nope",
				itemId: 0,
				field: "role",
				suggestedValue: "Nope",
			}),
		]);

		expect(result.applied).toBe(0);
		expect(result.skipped).toEqual([{ id: "s1", reason: "section not found" }]);
	});

	it("skips a missing item", () => {
		const result = applySuggestions(fixture(), [
			suggestion({
				sectionId: "work",
				itemId: 9,
				field: "role",
				suggestedValue: "Nope",
			}),
		]);

		expect(result.applied).toBe(0);
		expect(result.skipped).toEqual([{ id: "s1", reason: "item not found" }]);
	});

	it("skips a highlight with no index and no matching currentValue", () => {
		const result = applySuggestions(fixture(), [
			suggestion({
				sectionId: "work",
				itemId: 0,
				field: "highlights",
				currentValue: "no such bullet",
				suggestedValue: "Nope",
			}),
		]);

		expect(result.applied).toBe(0);
		expect(result.skipped).toEqual([
			{ id: "s1", reason: "current value not found" },
		]);
	});

	it("skips unsupported basics and section fields", () => {
		const result = applySuggestions(fixture(), [
			suggestion({ id: "b", field: "title", suggestedValue: "Nope" }),
			suggestion({
				id: "t",
				sectionId: "work",
				itemId: 0,
				field: "title",
				suggestedValue: "Nope",
			}),
			suggestion({
				id: "f",
				sectionId: "other",
				itemId: 0,
				field: "organization",
				suggestedValue: "Nope",
			}),
		]);

		expect(result.applied).toBe(0);
		expect(result.skipped).toEqual([
			{ id: "b", reason: "unsupported basics field" },
			{ id: "t", reason: "unsupported field" },
			{ id: "f", reason: "unsupported field" },
		]);
	});

	it("does not mutate the input data", () => {
		const data = fixture();
		const before = JSON.parse(JSON.stringify(data));

		applySuggestions(data, [
			suggestion({ field: "summary", suggestedValue: "Changed" }),
			suggestion({
				id: "h",
				sectionId: "work",
				itemId: 0,
				field: "highlights",
				action: "append",
				suggestedValue: "New bullet",
			}),
			suggestion({
				id: "f",
				sectionId: "other",
				itemId: 0,
				field: "text",
				suggestedValue: "Changed",
			}),
		]);

		expect(data).toEqual(before);
	});

	it("applies sequentially against live data", () => {
		const result = applySuggestions(fixture(), [
			suggestion({
				id: "a",
				sectionId: "work",
				itemId: 0,
				field: "highlights",
				action: "append",
				suggestedValue: "Mentored 3 engineers.",
			}),
			suggestion({
				id: "b",
				sectionId: "work",
				itemId: 0,
				field: "highlights",
				highlightIndex: 2,
				suggestedValue: "Mentored 5 engineers.",
			}),
		]);

		expect(result.applied).toBe(2);
		const section = result.data.sections[0];
		if (section.type === "timeline") {
			expect(section.items[0].highlights[2]).toBe("Mentored 5 engineers.");
		}
	});

	it("preserves order and unrelated fields", () => {
		const data = fixture();
		const result = applySuggestions(data, [
			suggestion({ field: "location", suggestedValue: "Bandung, Indonesia" }),
		]);

		expect(result.data.basics.links).toEqual(data.basics.links);
		expect(result.data.sections.map((s) => s.id)).toEqual(["work", "other"]);
		expect(result.data.sections[0]).toEqual(data.sections[0]);
	});
});

describe("normalizeSuggestions", () => {
	it("returns [] for non-array input", () => {
		expect(normalizeSuggestions(null)).toEqual([]);
		expect(normalizeSuggestions({})).toEqual([]);
		expect(normalizeSuggestions("nope")).toEqual([]);
	});

	it("drops entries without a usable suggestedValue or field", () => {
		const result = normalizeSuggestions([
			{ field: "summary", suggestedValue: "   " },
			{ suggestedValue: "Value" },
			{ field: "summary", suggestedValue: "Kept" },
			null,
			"string",
		]);

		expect(result).toHaveLength(1);
		expect(result[0].suggestedValue).toBe("Kept");
	});

	it("generates ids and defaults action to replace", () => {
		const result = normalizeSuggestions([
			{ field: "summary", suggestedValue: "A" },
			{ id: "given", field: "summary", suggestedValue: "B", action: "append" },
			{ field: "highlights", suggestedValue: "C", action: "bogus" },
		]);

		expect(result[0].id).toBe("suggestion-0");
		expect(result[0].action).toBe("replace");
		expect(result[1].id).toBe("given");
		expect(result[1].action).toBe("append");
		expect(result[2].action).toBe("replace");
	});

	it("coerces only valid string and index fields", () => {
		const result = normalizeSuggestions([
			{
				field: "highlights",
				sectionId: 42,
				itemId: -1,
				highlightIndex: 1.5,
				currentValue: 7,
				suggestedValue: "Ok",
				reason: null,
			},
		]);

		expect(result[0].sectionId).toBeUndefined();
		expect(result[0].itemId).toBeUndefined();
		expect(result[0].highlightIndex).toBeUndefined();
		expect(result[0].currentValue).toBe("");
		expect(result[0].reason).toBe("");
	});

	it("caps output at max", () => {
		const input = Array.from({ length: 15 }, (_, i) => ({
			field: "summary",
			suggestedValue: `v${i}`,
		}));

		expect(normalizeSuggestions(input)).toHaveLength(10);
		expect(normalizeSuggestions(input, 3)).toHaveLength(3);
	});

	it("accepts integer indices and keeps highlightIndex", () => {
		const result = normalizeSuggestions([
			{
				field: "highlights",
				sectionId: "work",
				itemId: 0,
				highlightIndex: 2,
				suggestedValue: "Ok",
			},
		]);

		expect(result[0].sectionId).toBe("work");
		expect(result[0].itemId).toBe(0);
		expect(result[0].highlightIndex).toBe(2);
	});
});
