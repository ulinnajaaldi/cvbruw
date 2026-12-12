import { type ParseResumeResult, parseResumeJson } from "./resume-io";
import type { ResumeData } from "./types";

/** Marks the resume payload inside a URL hash; the browser never sends hashes to the server. */
export const RESUME_HASH_PREFIX = "#resume=";

const MISSING_PAYLOAD_ERROR =
	"This link has no resume data. Ask for a fresh import link.";
const INVALID_PAYLOAD_ERROR =
	"This link's resume data is damaged or incomplete. Ask for a fresh import link.";

/** Keeps String.fromCharCode spreads small enough for large resumes. */
const CHUNK_SIZE = 0x8000;

/** UTF-8 bytes to a binary string, chunked so long resumes never overflow the call stack. */
function bytesToBinary(bytes: Uint8Array): string {
	let binary = "";
	for (let offset = 0; offset < bytes.length; offset += CHUNK_SIZE) {
		binary += String.fromCharCode(
			...bytes.subarray(offset, offset + CHUNK_SIZE),
		);
	}
	return binary;
}

function binaryToBytes(binary: string): Uint8Array {
	const bytes = new Uint8Array(binary.length);
	for (let index = 0; index < binary.length; index++) {
		bytes[index] = binary.charCodeAt(index);
	}
	return bytes;
}

function toBase64Url(base64: string): string {
	return base64.replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
}

/** Restores the padding atob expects; base64url in the hash has none. */
function fromBase64Url(payload: string): string {
	const base64 = payload.replace(/-/g, "+").replace(/_/g, "/");
	const padding = (4 - (base64.length % 4)) % 4;
	return base64 + "=".repeat(padding);
}

/** "#resume=..." -> payload; also accepts the bare payload or a whole URL. */
function extractPayload(hash: string): string {
	const trimmed = hash.trim();
	const hashIndex = trimmed.indexOf("#");
	const fragment = hashIndex >= 0 ? trimmed.slice(hashIndex + 1) : trimmed;
	const prefix = RESUME_HASH_PREFIX.slice(1);
	const payload = fragment.startsWith(prefix)
		? fragment.slice(prefix.length)
		: fragment;
	return payload.trim();
}

/** UTF-8 JSON -> base64url, no padding, safe in a URL hash. */
export function encodeResumeHash(data: ResumeData): string {
	const bytes = new TextEncoder().encode(JSON.stringify(data));
	return toBase64Url(btoa(bytesToBinary(bytes)));
}

/** Accepts "#resume=..." or the raw payload; returns parseResumeJson's result. */
export function decodeResumeHash(hash: string): ParseResumeResult {
	const payload = extractPayload(hash);
	if (!payload) return { ok: false, error: MISSING_PAYLOAD_ERROR };

	let json: string;
	try {
		json = new TextDecoder().decode(
			binaryToBytes(atob(fromBase64Url(payload))),
		);
	} catch {
		return { ok: false, error: INVALID_PAYLOAD_ERROR };
	}

	return parseResumeJson(json);
}

/** "<origin>/import#resume=..." - strips trailing slashes from origin. */
export function buildResumeImportUrl(origin: string, data: ResumeData): string {
	const base = origin.trim().replace(/\/+$/, "");
	return `${base}/import${RESUME_HASH_PREFIX}${encodeResumeHash(data)}`;
}
