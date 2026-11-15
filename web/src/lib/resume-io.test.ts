import { describe, expect, it } from "vitest";
import { parseResumeJson, resumeFileName, serializeResume } from "./resume-io";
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
						highlights: ["Shipped things.", ""],
					},
				],
			},
			{
				id: "other",
				title: "Other",
				type: "freeform",
				enabled: false,
				items: [{ label: "Skills", text: "TypeScript, Go" }],
			},
		],
	};
}

describe("resume JSON round-trip", () => {
	it("parses serialized data back to the same object", () => {
		const data = fixture();
		const result = parseResumeJson(serializeResume(data));
		expect(result).toEqual({ ok: true, data });
	});

	it("serializes the bare ResumeData object", () => {
		const parsed = JSON.parse(serializeResume(fixture()));
		expect(Object.keys(parsed).sort()).toEqual(["basics", "sections"]);
	});
});

describe("section visibility normalization", () => {
	it("defaults a missing enabled flag to visible", () => {
		const result = parseResumeJson(
			JSON.stringify({
				basics: { name: "A" },
				sections: [{ id: "work", title: "Work", type: "timeline", items: [] }],
			}),
		);
		expect(result.ok).toBe(true);
		if (!result.ok) return;
		expect(result.data.sections[0].enabled).toBe(true);
	});

	it("preserves enabled: false", () => {
		const result = parseResumeJson(
			JSON.stringify({
				basics: {},
				sections: [
					{
						id: "work",
						title: "Work",
						type: "timeline",
						enabled: false,
						items: [],
					},
				],
			}),
		);
		expect(result.ok).toBe(true);
		if (!result.ok) return;
		expect(result.data.sections[0].enabled).toBe(false);
	});
});

describe("invalid input", () => {
	it("rejects invalid JSON", () => {
		expect(parseResumeJson("{ not json")).toEqual({
			ok: false,
			error: "This file is not valid JSON.",
		});
	});

	it("rejects a non-resume object", () => {
		expect(parseResumeJson(JSON.stringify({ foo: 1 }))).toEqual({
			ok: false,
			error: "This file does not look like a cvbruw resume.",
		});
	});

	it("rejects a missing basics object", () => {
		expect(parseResumeJson(JSON.stringify({ sections: [] }))).toEqual({
			ok: false,
			error: "This file does not look like a cvbruw resume.",
		});
	});

	it("rejects arrays and null at the root", () => {
		expect(parseResumeJson("[]").ok).toBe(false);
		expect(parseResumeJson("null").ok).toBe(false);
	});

	it("rejects a file whose sections are all invalid", () => {
		expect(
			parseResumeJson(
				JSON.stringify({ basics: {}, sections: [{ id: "x", type: "nope" }] }),
			),
		).toEqual({ ok: false, error: "No valid sections found in this file." });
	});

	it("allows an empty sections array", () => {
		expect(
			parseResumeJson(JSON.stringify({ basics: {}, sections: [] })),
		).toEqual({
			ok: true,
			data: {
				basics: {
					name: "",
					phone: "",
					email: "",
					links: [],
					location: "",
					summary: "",
				},
				sections: [],
			},
		});
	});
});

describe("normalization details", () => {
	it("drops unknown keys", () => {
		const result = parseResumeJson(
			JSON.stringify({
				basics: { name: "A", extra: "drop me" },
				sections: [],
				extra: true,
			}),
		);
		expect(result.ok).toBe(true);
		if (!result.ok) return;
		expect(result.data).not.toHaveProperty("extra");
		expect(result.data.basics).not.toHaveProperty("extra");
	});

	it("coerces non-array highlights to an empty array", () => {
		const result = parseResumeJson(
			JSON.stringify({
				basics: {},
				sections: [
					{
						id: "work",
						title: "Work",
						type: "timeline",
						items: [{ organization: "Acme", highlights: "not-an-array" }],
					},
				],
			}),
		);
		expect(result.ok).toBe(true);
		if (!result.ok) return;
		const section = result.data.sections[0];
		if (section.type !== "timeline") throw new Error("expected timeline");
		expect(section.items[0].highlights).toEqual([]);
	});

	it("derives a missing section id from the title", () => {
		const result = parseResumeJson(
			JSON.stringify({
				basics: {},
				sections: [{ title: "Side Projects", type: "freeform" }],
			}),
		);
		expect(result.ok).toBe(true);
		if (!result.ok) return;
		expect(result.data.sections[0].id).toBe("side-projects");
		expect(result.data.sections[0].title).toBe("Side Projects");
		expect(result.data.sections[0].items).toEqual([]);
	});

	it("keeps title only when it is a string", () => {
		const withTitle = parseResumeJson(
			JSON.stringify({ basics: { title: "Engineer" }, sections: [] }),
		);
		const withNumber = parseResumeJson(
			JSON.stringify({ basics: { title: 7 }, sections: [] }),
		);
		expect(withTitle.ok && withTitle.data.basics.title).toBe("Engineer");
		expect(withNumber.ok && withNumber.data.basics).not.toHaveProperty("title");
	});

	it("makes duplicate section ids unique in input order", () => {
		const result = parseResumeJson(
			JSON.stringify({
				basics: {},
				sections: [
					{ id: "work", title: "First", type: "timeline", items: [] },
					{ id: "work", title: "Second", type: "freeform", items: [] },
				],
			}),
		);
		expect(result.ok).toBe(true);
		if (!result.ok) return;
		expect(result.data.sections).toHaveLength(2);
		expect(result.data.sections.map((s) => s.id)).toEqual(["work", "work-2"]);
		expect(result.data.sections.map((s) => s.title)).toEqual([
			"First",
			"Second",
		]);
	});
});

describe("resumeFileName", () => {
	it("slugifies the name", () => {
		expect(resumeFileName(fixture())).toBe("aldilla-ulinnaja-resume.json");
	});

	it("falls back when the name is empty", () => {
		const data = fixture();
		data.basics.name = "";
		expect(resumeFileName(data)).toBe("resume-resume.json");
	});
});
