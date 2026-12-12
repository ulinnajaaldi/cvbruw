import { describe, expect, it } from "vitest";
import {
	buildResumeImportUrl,
	decodeResumeHash,
	encodeResumeHash,
	RESUME_HASH_PREFIX,
} from "./resume-link";
import type { ResumeData } from "./types";

function fixture(name = "Aldilla Ulinnaja"): ResumeData {
	return {
		basics: {
			name,
			phone: "+62 812 0000 0000",
			email: "aldilla@example.com",
			links: [
				{
					label: "linkedin.com/in/aldilla",
					url: "https://linkedin.com/in/aldilla",
				},
			],
			location: "Jakarta, Indonesia",
			title: "Backend Engineer",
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

/** Mirrors the encoder so tests can build a payload for arbitrary JSON. */
function encodeJson(raw: string): string {
	return btoa(raw).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
}

describe("encodeResumeHash", () => {
	it("round-trips an ASCII resume", () => {
		const data = fixture();
		expect(decodeResumeHash(encodeResumeHash(data))).toEqual({
			ok: true,
			data,
		});
	});

	it("round-trips unicode content", () => {
		const data = fixture("Müller");
		data.basics.summary = "Muller - 日本語のテキスト - emoji 🚀";
		if (data.sections[0].type !== "timeline") {
			throw new Error("expected a timeline section");
		}
		data.sections[0].items[0].role = "Ingénieur logiciel";
		data.sections[0].items[0].highlights = ["Café, naïve, résumé — 東京"];
		expect(decodeResumeHash(encodeResumeHash(data))).toEqual({
			ok: true,
			data,
		});
	});

	it("produces base64url without padding, pluses, or slashes", () => {
		const encoded = encodeResumeHash(fixture());
		expect(encoded).not.toMatch(/[+/=]/);
		expect(encoded).toMatch(/^[A-Za-z0-9_-]+$/);
	});

	it("round-trips payloads larger than one encoder chunk", () => {
		const data = fixture();
		data.basics.summary = "x".repeat(100_000);
		const encoded = encodeResumeHash(data);
		expect(encoded.length).toBeGreaterThan(0x8000);
		expect(decodeResumeHash(encoded)).toEqual({ ok: true, data });
	});
});

describe("decodeResumeHash", () => {
	it("accepts the payload with the hash prefix", () => {
		const data = fixture();
		const payload = encodeResumeHash(data);
		expect(decodeResumeHash(`${RESUME_HASH_PREFIX}${payload}`)).toEqual({
			ok: true,
			data,
		});
	});

	it("accepts the raw payload without the prefix", () => {
		const data = fixture();
		const payload = encodeResumeHash(data);
		expect(decodeResumeHash(payload)).toEqual({ ok: true, data });
	});

	it("accepts a whole import URL", () => {
		const data = fixture();
		const url = buildResumeImportUrl("https://cvbruw.app", data);
		expect(decodeResumeHash(url)).toEqual({ ok: true, data });
	});

	it("rejects a missing payload", () => {
		expect(decodeResumeHash("")).toEqual({
			ok: false,
			error: "This link has no resume data. Ask for a fresh import link.",
		});
		expect(decodeResumeHash("#resume=")).toEqual({
			ok: false,
			error: "This link has no resume data. Ask for a fresh import link.",
		});
	});

	it("rejects invalid base64url with a friendly error", () => {
		expect(decodeResumeHash("#resume=%%%not-base64%%%")).toEqual({
			ok: false,
			error:
				"This link's resume data is damaged or incomplete. Ask for a fresh import link.",
		});
	});

	it("rejects valid base64 that is not a resume", () => {
		const payload = encodeJson(JSON.stringify({ foo: 1 }));
		expect(decodeResumeHash(`#resume=${payload}`)).toEqual({
			ok: false,
			error: "This file does not look like a cvbruw resume.",
		});
	});

	it("rejects valid base64 that is not JSON", () => {
		const payload = encodeJson("not json");
		expect(decodeResumeHash(`#resume=${payload}`)).toEqual({
			ok: false,
			error: "This file is not valid JSON.",
		});
	});
});

describe("buildResumeImportUrl", () => {
	it("builds an import URL with the payload in the hash", () => {
		const data = fixture();
		const url = buildResumeImportUrl("https://cvbruw.app", data);
		expect(url).toBe(
			`https://cvbruw.app/import#resume=${encodeResumeHash(data)}`,
		);
	});

	it("strips trailing slashes from the origin", () => {
		const data = fixture();
		expect(buildResumeImportUrl("https://cvbruw.app///", data)).toBe(
			`https://cvbruw.app/import#resume=${encodeResumeHash(data)}`,
		);
	});

	it("keeps a path prefix in the origin", () => {
		expect(
			buildResumeImportUrl("http://localhost:3000/base/", fixture()),
		).toMatch(/^http:\/\/localhost:3000\/base\/import#resume=/);
	});
});
