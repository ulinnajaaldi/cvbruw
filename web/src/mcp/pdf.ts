import { renderToBuffer } from "@react-pdf/renderer";
import { createElement } from "react";
import type { ResumeData } from "#/lib/types";
import { ResumeDocument } from "../../../packages/generator/src/template";

/**
 * Renders the resume with the same React-PDF template the web editor and the
 * CLI use, so an MCP-rendered PDF is byte-for-byte the export users get.
 */
export async function renderResumePdf(data: ResumeData): Promise<Uint8Array> {
	// The template is typed loosely (same shape the server function uses); the
	// cast keeps react-pdf's stricter ReactElement<DocumentProps> signature happy.
	const document = createElement(ResumeDocument, {
		data,
	}) as unknown as Parameters<typeof renderToBuffer>[0];
	const buffer = await renderToBuffer(document);
	return new Uint8Array(buffer);
}

/** Base64 without depending on Node's Buffer (works in Bun, Node and Vercel). */
export function toBase64(bytes: Uint8Array): string {
	const chunkSize = 0x8000;
	let binary = "";
	for (let i = 0; i < bytes.length; i += chunkSize) {
		binary += String.fromCharCode(...bytes.subarray(i, i + chunkSize));
	}
	return btoa(binary);
}

/** "jane-doe-resume.pdf", mirroring the editor's download slug rule. */
export function pdfFileName(data: ResumeData): string {
	const slug = (data.basics.name || "resume")
		.toLowerCase()
		.replace(/[^a-z0-9]+/g, "-")
		.replace(/(^-|-$)/g, "");
	return `${slug || "resume"}-resume.pdf`;
}
