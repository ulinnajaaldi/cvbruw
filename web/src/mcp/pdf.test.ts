import { describe, expect, it } from "vitest";
import sampleData from "#/lib/sample-resume-data.json";
import type { ResumeData } from "#/lib/types";
import { pdfFileName, renderResumePdf, toBase64 } from "./pdf";

const SAMPLE = sampleData as ResumeData;

describe("pdf export", () => {
	it("renders a real PDF from the sample resume", async () => {
		const bytes = await renderResumePdf(SAMPLE);
		expect(bytes.byteLength).toBeGreaterThan(1000);
		const header = new TextDecoder().decode(bytes.subarray(0, 5));
		expect(header).toBe("%PDF-");
	});

	it("encodes bytes as base64", async () => {
		const bytes = new Uint8Array([37, 80, 68, 70]); // %PDF
		expect(toBase64(bytes)).toBe("JVBERg==");
	});

	it("uses the editor's download slug", () => {
		expect(pdfFileName(SAMPLE)).toMatch(/-resume\.pdf$/);
		expect(
			pdfFileName({
				...SAMPLE,
				basics: { ...SAMPLE.basics, name: "Ada Lovelace" },
			}),
		).toBe("ada-lovelace-resume.pdf");
		expect(
			pdfFileName({ ...SAMPLE, basics: { ...SAMPLE.basics, name: "" } }),
		).toBe("resume-resume.pdf");
	});
});
