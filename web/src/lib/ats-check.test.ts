import { describe, expect, it } from "vitest";
import { runAtsChecks } from "./ats-check";
import type { ResumeBasics, ResumeData } from "./types";

function makeResume(overrides?: {
	basics?: Partial<ResumeBasics>;
	sections?: ResumeData["sections"];
}): ResumeData {
	return {
		basics: {
			name: "Ada Engineer",
			phone: "+1 555 000 0000",
			email: "ada@example.com",
			links: [],
			location: "City, Country",
			summary: "Experienced engineer focused on reliable systems.",
			...(overrides?.basics ?? {}),
		},
		sections: overrides?.sections ?? [
			{
				id: "work",
				title: "Work Experience",
				type: "timeline",
				enabled: true,
				items: [
					{
						organization: "Acme",
						location: "City",
						dateStart: "Jan 2022",
						dateEnd: "Present",
						role: "Engineer",
						highlights: ["Shipped things."],
					},
				],
			},
		],
	};
}

function bySeverity(
	issues: ReturnType<typeof runAtsChecks>,
	severity: "error" | "warning" | "info",
) {
	return issues.filter((i) => i.severity === severity);
}

describe("runAtsChecks", () => {
	it("reports no errors or warnings on a clean fixture", () => {
		const issues = runAtsChecks(makeResume());
		expect(bySeverity(issues, "error")).toEqual([]);
		expect(bySeverity(issues, "warning")).toEqual([]);
	});

	it("flags a missing name as an error", () => {
		const issues = runAtsChecks(makeResume({ basics: { name: "" } }));
		const errors = bySeverity(issues, "error");
		expect(errors).toHaveLength(1);
		expect(errors[0].message).toBe("Add your full name.");
		expect(errors[0].id).toBe("ats-error-empty-name");
	});

	it("flags a missing email as an error", () => {
		const issues = runAtsChecks(makeResume({ basics: { email: "" } }));
		const errors = bySeverity(issues, "error");
		expect(errors).toHaveLength(1);
		expect(errors[0].message).toBe(
			"Add an email address so recruiters can reach you.",
		);
	});

	it("flags all sections hidden as an error", () => {
		const issues = runAtsChecks(
			makeResume({
				sections: [
					{
						id: "work",
						title: "Work Experience",
						type: "timeline",
						enabled: false,
						items: [],
					},
				],
			}),
		);
		const errors = bySeverity(issues, "error");
		expect(errors).toHaveLength(1);
		expect(errors[0].message).toBe(
			"All sections are hidden; the PDF will contain only your header and summary.",
		);
	});

	it("flags no sections at all as an error", () => {
		const issues = runAtsChecks(makeResume({ sections: [] }));
		const errors = bySeverity(issues, "error");
		expect(errors).toHaveLength(1);
		expect(errors[0].message).toBe(
			"Add at least one section before exporting.",
		);
	});

	it("flags an empty visible section as a warning", () => {
		const issues = runAtsChecks(
			makeResume({
				sections: [
					{
						id: "work",
						title: "Work Experience",
						type: "timeline",
						enabled: true,
						items: [],
					},
				],
			}),
		);
		const warnings = bySeverity(issues, "warning");
		expect(warnings).toHaveLength(1);
		expect(warnings[0].message).toBe('"Work Experience" has no entries.');
		expect(warnings[0].sectionId).toBe("work");
	});

	it("does not warn about a hidden empty section", () => {
		const issues = runAtsChecks(
			makeResume({
				sections: [
					{
						id: "work",
						title: "Work Experience",
						type: "timeline",
						enabled: true,
						items: [
							{
								organization: "Acme",
								dateStart: "Jan 2022",
								dateEnd: "Present",
								role: "Engineer",
								highlights: ["x"],
							},
						],
					},
					{
						id: "other",
						title: "Other",
						type: "freeform",
						enabled: false,
						items: [],
					},
				],
			}),
		);
		expect(bySeverity(issues, "warning")).toEqual([]);
	});

	it("flags a timeline item missing organization, role, and dates", () => {
		const issues = runAtsChecks(
			makeResume({
				sections: [
					{
						id: "work",
						title: "Work Experience",
						type: "timeline",
						enabled: true,
						items: [
							{
								organization: "",
								dateStart: "",
								dateEnd: "",
								role: "",
								highlights: ["Shipped things."],
							},
						],
					},
				],
			}),
		);
		const warnings = bySeverity(issues, "warning");
		expect(warnings.map((w) => w.message)).toEqual([
			'"Work Experience" entry 1 has no organization.',
			'"Work Experience" entry 1 has no role/title.',
			'"Work Experience" entry 1 has incomplete dates.',
		]);
		expect(warnings[0].itemIndex).toBe(0);
	});

	it("flags a timeline item with no bullet points", () => {
		const issues = runAtsChecks(
			makeResume({
				sections: [
					{
						id: "work",
						title: "Work Experience",
						type: "timeline",
						enabled: true,
						items: [
							{
								organization: "Acme",
								dateStart: "Jan 2022",
								dateEnd: "Present",
								role: "Engineer",
								highlights: [""],
							},
						],
					},
				],
			}),
		);
		const warnings = bySeverity(issues, "warning");
		expect(warnings).toHaveLength(1);
		expect(warnings[0].message).toBe(
			'"Work Experience" entry 1 has no bullet points.',
		);
	});

	it("flags a summary longer than 600 characters", () => {
		const issues = runAtsChecks(
			makeResume({ basics: { summary: "x".repeat(601) } }),
		);
		const warnings = bySeverity(issues, "warning");
		expect(warnings).toHaveLength(1);
		expect(warnings[0].message).toBe(
			"The summary is long; recruiters scan it in seconds. Aim for 2–3 sentences.",
		);
	});

	it("flags duplicate visible section titles", () => {
		const issues = runAtsChecks(
			makeResume({
				sections: [
					{
						id: "work",
						title: "Work Experience",
						type: "timeline",
						enabled: true,
						items: [
							{
								organization: "Acme",
								dateStart: "Jan 2022",
								dateEnd: "Present",
								role: "Engineer",
								highlights: ["x"],
							},
						],
					},
					{
						id: "work-2",
						title: "Work Experience",
						type: "timeline",
						enabled: true,
						items: [
							{
								organization: "Acme",
								dateStart: "Jan 2022",
								dateEnd: "Present",
								role: "Engineer",
								highlights: ["x"],
							},
						],
					},
				],
			}),
		);
		const warnings = bySeverity(issues, "warning");
		expect(warnings).toHaveLength(1);
		expect(warnings[0].message).toBe(
			'Two sections are both titled "Work Experience".',
		);
	});

	it("flags a malformed email", () => {
		const issues = runAtsChecks(
			makeResume({ basics: { email: "not-an-email" } }),
		);
		const warnings = bySeverity(issues, "warning");
		expect(warnings).toHaveLength(1);
		expect(warnings[0].message).toBe("The email address looks malformed.");
	});

	it("flags a custom section title as info", () => {
		const issues = runAtsChecks(
			makeResume({
				sections: [
					{
						id: "weird",
						title: "My Weird Section",
						type: "freeform",
						enabled: true,
						items: [{ label: "Skills", text: "TS" }],
					},
				],
			}),
		);
		const infos = bySeverity(issues, "info");
		expect(infos).toHaveLength(1);
		expect(infos[0].message).toBe(
			"Custom section header 'My Weird Section'; some parsers only recognize standard headers.",
		);
		expect(infos[0].sectionId).toBe("weird");
	});

	it("treats whitespace-only name and email as empty", () => {
		const issues = runAtsChecks(
			makeResume({ basics: { name: "   ", email: "  \t  " } }),
		);
		const errors = bySeverity(issues, "error");
		expect(errors).toHaveLength(2);
		expect(errors.map((e) => e.id)).toEqual([
			"ats-error-empty-name",
			"ats-error-empty-email",
		]);
	});
});
