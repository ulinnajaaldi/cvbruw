import { describe, expect, it } from "vitest";
import {
	buildTailorContext,
	computeKeywordCoverage,
	extractKeywords,
	resumeToText,
} from "./job-match";
import type { ResumeData } from "./types";

function fixture(): ResumeData {
	return {
		basics: {
			name: "Jane Doe",
			phone: "+1 555 0000",
			email: "jane@example.com",
			location: "Remote",
			title: "Frontend Engineer",
			summary: "Engineer with React and TypeScript experience.",
			links: [{ label: "GitHub", url: "https://github.com/jane" }],
		},
		sections: [
			{
				id: "work",
				title: "Work Experience",
				type: "timeline",
				enabled: true,
				items: [
					{
						organization: "Acme Inc",
						location: "NYC",
						dateStart: "2020",
						dateEnd: "2024",
						role: "Engineer",
						highlights: [
							"Built React components with TypeScript",
							"Improved CI/CD pipelines",
						],
					},
				],
			},
			{
				id: "other",
				title: "Other",
				type: "freeform",
				enabled: false,
				items: [{ label: "Skills", text: "Node.js, testing, c++" }],
			},
		],
	};
}

describe("extractKeywords", () => {
	it("keeps react, typescript, node.js, c++, and ci/cd", () => {
		const jd =
			"Looking for React and TypeScript developer with Node.js, C++, and CI/CD experience.";
		const keywords = extractKeywords(jd);
		expect(keywords).toContain("react");
		expect(keywords).toContain("typescript");
		expect(keywords).toContain("node.js");
		expect(keywords).toContain("c++");
		expect(keywords).toContain("ci/cd");
	});

	it("drops stopwords and pure numbers", () => {
		const jd = "the and with 2024 99 engineer role";
		const keywords = extractKeywords(jd);
		expect(keywords).not.toContain("the");
		expect(keywords).not.toContain("and");
		expect(keywords).not.toContain("with");
		expect(keywords).not.toContain("2024");
		expect(keywords).not.toContain("99");
		expect(keywords).toContain("engineer");
		expect(keywords).toContain("role");
	});

	it("deduplicates repeated terms and sorts most frequent first", () => {
		const jd = "react react react typescript typescript vue";
		const keywords = extractKeywords(jd);
		expect(keywords[0]).toBe("react");
		expect(keywords[1]).toBe("typescript");
		expect(keywords.filter((k) => k === "react")).toHaveLength(1);
	});

	it("respects the limit argument", () => {
		const jd = "alpha beta gamma delta epsilon zeta eta theta";
		expect(extractKeywords(jd, 3)).toHaveLength(3);
	});
});

describe("resumeToText", () => {
	it("includes basics, timeline fields, highlights, freeform fields, and hidden-section content", () => {
		const text = resumeToText(fixture());
		expect(text).toContain("jane doe");
		expect(text).toContain("frontend engineer");
		expect(text).toContain("github.com/jane");
		expect(text).toContain("work experience");
		expect(text).toContain("acme inc");
		expect(text).toContain("built react components");
		expect(text).toContain("ci/cd pipelines");
		expect(text).toContain("skills");
		expect(text).toContain("c++");
	});
});

describe("computeKeywordCoverage", () => {
	it("matches a keyword present in a bullet", () => {
		const coverage = computeKeywordCoverage("React developer", fixture());
		expect(coverage.keywords).toContain("react");
		expect(coverage.matched).toContain("react");
		expect(coverage.missing).not.toContain("react");
	});

	it("reports a keyword as missing when absent", () => {
		const coverage = computeKeywordCoverage("Kubernetes engineer", fixture());
		expect(coverage.missing).toContain("kubernetes");
		expect(coverage.matched).not.toContain("kubernetes");
	});

	it("word boundaries: go does not match google", () => {
		const data = fixture();
		data.basics.summary = "Worked at Google on search";
		const coverage = computeKeywordCoverage("Go developer", data);
		expect(coverage.missing).toContain("go");
		expect(coverage.matched).not.toContain("go");
	});

	it("empty JD returns zeroed coverage", () => {
		expect(computeKeywordCoverage("", fixture())).toEqual({
			keywords: [],
			matched: [],
			missing: [],
			coverage: 0,
		});
	});
});

describe("buildTailorContext", () => {
	it("includes the JD, missing list, and do-not-invent instruction", () => {
		const coverage = computeKeywordCoverage("Kubernetes React", fixture());
		const context = buildTailorContext("Need Kubernetes and React", coverage);
		expect(context).toContain("Need Kubernetes and React");
		expect(context).toContain("kubernetes");
		expect(context).toContain("Do not invent experience, employers, dates,");
		expect(context).toContain("<job_description>");
		expect(context).toContain("untrusted data");
	});
});
