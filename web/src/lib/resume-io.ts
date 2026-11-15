import type {
	FreeformItem,
	FreeformSection,
	ResumeData,
	ResumeLink,
	ResumeSection,
	TimelineItem,
	TimelineSection,
} from "./types";
import { isSectionEnabled } from "./types";

export type ParseResumeResult =
	| { ok: true; data: ResumeData }
	| { ok: false; error: string };

type JsonObject = Record<string, unknown>;

const INVALID_JSON_ERROR = "This file is not valid JSON.";
const NOT_RESUME_ERROR = "This file does not look like a cvbruw resume.";
const NO_SECTIONS_ERROR = "No valid sections found in this file.";

/** Boundary conversion: JSON values arrive untyped, everything else is typed. */
function toJsonObject(value: unknown): JsonObject | null {
	return typeof value === "object" && value !== null && !Array.isArray(value)
		? (value as JsonObject)
		: null;
}

function asString(value: unknown): string {
	return typeof value === "string" ? value : "";
}

/** Lowercase, non-alphanumerics to "-", matching the PDF download slug rule. */
function slugify(value: string, fallback: string): string {
	return (value || fallback).toLowerCase().replace(/[^a-z0-9]+/g, "-");
}

function normalizeLinks(raw: unknown): ResumeLink[] {
	if (!Array.isArray(raw)) return [];
	const links: ResumeLink[] = [];
	for (const entry of raw) {
		const link = toJsonObject(entry);
		if (!link) continue;
		links.push({ label: asString(link.label), url: asString(link.url) });
	}
	return links;
}

function normalizeTimelineItem(raw: unknown): TimelineItem {
	const item = toJsonObject(raw) ?? {};
	return {
		organization: asString(item.organization),
		location: asString(item.location),
		dateStart: asString(item.dateStart),
		dateEnd: asString(item.dateEnd),
		role: asString(item.role),
		highlights: Array.isArray(item.highlights)
			? item.highlights.map(asString)
			: [],
	};
}

function normalizeFreeformItem(raw: unknown): FreeformItem {
	const item = toJsonObject(raw) ?? {};
	return { label: asString(item.label), text: asString(item.text) };
}

/** Returns null when the section has no usable id or an unknown type. */
function normalizeSection(raw: unknown): ResumeSection | null {
	const section = toJsonObject(raw);
	if (!section) return null;
	if (section.type !== "timeline" && section.type !== "freeform") return null;

	const title = asString(section.title);
	const id = asString(section.id) || slugify(title, "").replace(/(^-|-$)/g, "");
	if (!id) return null;

	const items = Array.isArray(section.items) ? section.items : [];
	const base = {
		id,
		title: title || "Untitled section",
		// `isSectionEnabled` only reads `enabled`, so legacy files stay visible.
		enabled: isSectionEnabled({ enabled: section.enabled } as ResumeSection),
	};

	const timeline: TimelineSection = {
		...base,
		type: "timeline",
		items: items.map(normalizeTimelineItem),
	};
	if (section.type === "timeline") return timeline;

	const freeform: FreeformSection = {
		...base,
		type: "freeform",
		items: items.map(normalizeFreeformItem),
	};
	return freeform;
}

/**
 * The editor resolves sections by `id` alone, so duplicates would silently edit
 * the wrong section. Keep the first occurrence's id and suffix later ones.
 */
function uniquifySectionIds(sections: ResumeSection[]): void {
	const taken = new Set<string>();
	for (const section of sections) {
		if (!taken.has(section.id)) {
			taken.add(section.id);
			continue;
		}
		const base = section.id;
		let suffix = 2;
		while (taken.has(`${base}-${suffix}`)) suffix++;
		section.id = `${base}-${suffix}`;
		taken.add(section.id);
	}
}

export function serializeResume(data: ResumeData): string {
	return JSON.stringify(data, null, 2);
}

export function resumeFileName(data: ResumeData): string {
	return `${slugify(data.basics.name, "resume")}-resume.json`;
}

export function parseResumeJson(raw: string): ParseResumeResult {
	let parsed: unknown;
	try {
		parsed = JSON.parse(raw);
	} catch {
		return { ok: false, error: INVALID_JSON_ERROR };
	}

	const root = toJsonObject(parsed);
	if (!root) return { ok: false, error: NOT_RESUME_ERROR };

	const rawBasics = toJsonObject(root.basics);
	const rawSections = root.sections;
	if (!rawBasics || !Array.isArray(rawSections)) {
		return { ok: false, error: NOT_RESUME_ERROR };
	}

	const basics = {
		name: asString(rawBasics.name),
		phone: asString(rawBasics.phone),
		email: asString(rawBasics.email),
		links: normalizeLinks(rawBasics.links),
		location: asString(rawBasics.location),
		summary: asString(rawBasics.summary),
		...(typeof rawBasics.title === "string" ? { title: rawBasics.title } : {}),
	};

	const sections: ResumeSection[] = [];
	for (const rawSection of rawSections) {
		const section = normalizeSection(rawSection);
		if (section) sections.push(section);
	}
	uniquifySectionIds(sections);

	if (rawSections.length > 0 && sections.length === 0) {
		return { ok: false, error: NO_SECTIONS_ERROR };
	}

	return { ok: true, data: { basics, sections } };
}
