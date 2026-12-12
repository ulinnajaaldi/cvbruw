/**
 * Pure domain layer over a cvbruw resume document.
 *
 * Every function is synchronous, does no I/O and never mutates its input: the
 * mutating helpers clone the document first and return the new copy. The MCP
 * tool handlers own transport, persistence and turning errors into messages.
 *
 * Errors are `ResumeOpError` with an agent-facing message: name the id, the
 * valid range, or the field the caller should have used instead.
 */
import { parseResumeJson } from "#/lib/resume-io";
import type {
	FreeformItem,
	ResumeData,
	ResumeSection,
	TimelineItem,
} from "#/lib/types";
import { emptyResumeData, isSectionEnabled } from "#/lib/types";

/** An invalid resume edit; the message is written for the calling agent. */
export class ResumeOpError extends Error {
	constructor(message: string) {
		super(message);
		this.name = "ResumeOpError";
	}
}

const TIMELINE_FIELDS = [
	"organization",
	"location",
	"dateStart",
	"dateEnd",
	"role",
	"highlights",
] as const;

const FREEFORM_FIELDS = ["label", "text"] as const;

const REQUIRED_TIMELINE_FIELDS = [
	"organization",
	"role",
	"dateStart",
	"dateEnd",
	"highlights",
] as const;

const REQUIRED_FREEFORM_FIELDS = ["label", "text"] as const;

const SUPPORTED_OPERATIONS = [
	"update_basics",
	"add_section",
	"update_section",
	"remove_section",
	"move_section",
	"add_item",
	"update_item",
	"remove_item",
	"move_item",
] as const;

/** Strings stay strings; other JSON scalars are stringified instead of thrown away. */
function asText(value: unknown): string {
	if (typeof value === "string") return value;
	if (value === undefined || value === null) return "";
	return String(value);
}

function toRecord(value: unknown): Record<string, unknown> | null {
	return typeof value === "object" && value !== null && !Array.isArray(value)
		? (value as Record<string, unknown>)
		: null;
}

/** Short human-readable description of an unexpected JSON value, for error messages. */
function describeValue(value: unknown): string {
	if (value === null) return "null";
	if (Array.isArray(value)) return "an array";
	if (typeof value === "object") return "an object";
	if (typeof value === "string") {
		const preview = value.length > 40 ? `${value.slice(0, 40)}...` : value;
		return `the string "${preview}"`;
	}
	return `${typeof value} ${String(value)}`;
}

/** Deep copy so a failed or rejected edit can never bleed into the caller's document. */
function cloneResume(data: ResumeData): ResumeData {
	return structuredClone(data);
}

/** Same slug rule as the JSON normalizer's id fallback: lowercase, runs of other chars to "-". */
function slugify(value: string, fallback: string): string {
	const slug = value
		.toLowerCase()
		.replace(/[^a-z0-9]+/g, "-")
		.replace(/(^-|-$)/g, "");
	return slug || fallback;
}

function uniqueSectionId(data: ResumeData, base: string): string {
	const taken = new Set(data.sections.map((section) => section.id));
	if (!taken.has(base)) return base;
	let suffix = 2;
	while (taken.has(`${base}-${suffix}`)) suffix += 1;
	return `${base}-${suffix}`;
}

function requireSection(data: ResumeData, sectionId: string): ResumeSection {
	const section = data.sections.find((candidate) => candidate.id === sectionId);
	if (section) return section;
	const available = data.sections
		.map((candidate) => `"${candidate.id}"`)
		.join(", ");
	throw new ResumeOpError(
		`No section with id "${sectionId}". Available ids: ${available || "(none - add a section with resume_add_section first)"}. Call resume_get_outline to list sections.`,
	);
}

function findSection(
	data: ResumeData,
	sectionId: string,
): ResumeSection | undefined {
	return data.sections.find((section) => section.id === sectionId);
}

/** Throws when `index` is not an existing entry position (0..items.length-1). */
function assertItemIndex(section: ResumeSection, index: number): void {
	const count = section.items.length;
	if (Number.isInteger(index) && index >= 0 && index < count) return;
	const range =
		count === 0
			? "the section has no entries yet"
			: `valid indexes are 0..${count - 1}`;
	throw new ResumeOpError(
		`Entry index ${index} is out of range for section "${section.id}" (${count} ${count === 1 ? "entry" : "entries"}; ${range}). Call resume_get_outline to see the current entries.`,
	);
}

/** Throws when `index` is not a valid insert position (0..items.length). */
function assertInsertIndex(section: ResumeSection, index: number): void {
	const count = section.items.length;
	if (Number.isInteger(index) && index >= 0 && index <= count) return;
	throw new ResumeOpError(
		`Insert index ${index} is out of range for section "${section.id}": it has ${count} ${count === 1 ? "entry" : "entries"}, so use 0..${count} (index ${count} appends at the end).`,
	);
}

/**
 * Clamps to an integer inside 0..max. Only the move helpers use this: they
 * accept a far target and document the clamp instead of failing, because the
 * caller usually just wants the entry at the top or bottom.
 */
function clampIndex(value: number, max: number): number {
	const integer = Number.isFinite(value) ? Math.trunc(value) : 0;
	return Math.max(0, Math.min(integer, Math.max(0, max)));
}

function normalizeHighlights(value: unknown): string[] {
	if (!Array.isArray(value)) {
		throw new ResumeOpError(
			`"highlights" must be an array of strings with one achievement per string, e.g. ["Cut crash rate from 5% to 0.2%"]. Received ${describeValue(value)}.`,
		);
	}
	return value.map(asText);
}

function invalidFieldError(
	section: ResumeSection,
	field: string,
): ResumeOpError {
	const valid =
		section.type === "timeline"
			? TIMELINE_FIELDS.join(", ")
			: FREEFORM_FIELDS.join(", ");
	return new ResumeOpError(
		`Entry field "${field}" is not valid for section "${section.id}" (${section.type}). Valid fields: ${valid}.`,
	);
}

function toTimelineItem(raw: unknown, section: ResumeSection): TimelineItem {
	const record = toRecord(raw);
	if (!record) {
		throw new ResumeOpError(
			`An entry for timeline section "${section.id}" must be an object with organization, role, dateStart, dateEnd, highlights and optional location. Received ${describeValue(raw)}.`,
		);
	}
	const missing = REQUIRED_TIMELINE_FIELDS.filter(
		(field) => record[field] === undefined,
	);
	if (missing.length > 0) {
		const looksFreeform = "label" in record || "text" in record;
		if (looksFreeform && !("organization" in record)) {
			throw new ResumeOpError(
				`Section "${section.id}" is a timeline section, but the entry looks like a freeform entry (label/text). Timeline entries need organization, role, dateStart, dateEnd, highlights (location is optional).`,
			);
		}
		throw new ResumeOpError(
			`Timeline entry for section "${section.id}" is missing ${missing.join(", ")}. Required fields: organization, role, dateStart, dateEnd, highlights; optional: location.`,
		);
	}
	return {
		organization: asText(record.organization),
		location: asText(record.location),
		dateStart: asText(record.dateStart),
		dateEnd: asText(record.dateEnd),
		role: asText(record.role),
		highlights: normalizeHighlights(record.highlights),
	};
}

function toFreeformItem(raw: unknown, section: ResumeSection): FreeformItem {
	const record = toRecord(raw);
	if (!record) {
		throw new ResumeOpError(
			`An entry for freeform section "${section.id}" must be an object with label and text. Received ${describeValue(raw)}.`,
		);
	}
	const missing = REQUIRED_FREEFORM_FIELDS.filter(
		(field) => record[field] === undefined,
	);
	if (missing.length > 0) {
		const looksTimeline =
			"organization" in record || "role" in record || "highlights" in record;
		if (looksTimeline && !("label" in record)) {
			throw new ResumeOpError(
				`Section "${section.id}" is a freeform section, but the entry looks like a timeline entry (organization/role/highlights). Freeform entries need label and text.`,
			);
		}
		throw new ResumeOpError(
			`Freeform entry for section "${section.id}" is missing ${missing.join(", ")}. Required fields: label, text.`,
		);
	}
	return { label: asText(record.label), text: asText(record.text) };
}

function toTimelinePatch(
	record: Record<string, unknown>,
	section: ResumeSection,
): Partial<TimelineItem> {
	const patch: Partial<TimelineItem> = {};
	for (const [field, value] of Object.entries(record)) {
		if (value === undefined) continue;
		switch (field) {
			case "organization":
				patch.organization = asText(value);
				break;
			case "location":
				patch.location = asText(value);
				break;
			case "dateStart":
				patch.dateStart = asText(value);
				break;
			case "dateEnd":
				patch.dateEnd = asText(value);
				break;
			case "role":
				patch.role = asText(value);
				break;
			case "highlights":
				patch.highlights = normalizeHighlights(value);
				break;
			default:
				throw invalidFieldError(section, field);
		}
	}
	return patch;
}

function toFreeformPatch(
	record: Record<string, unknown>,
	section: ResumeSection,
): Partial<FreeformItem> {
	const patch: Partial<FreeformItem> = {};
	for (const [field, value] of Object.entries(record)) {
		if (value === undefined) continue;
		if (field === "label") patch.label = asText(value);
		else if (field === "text") patch.text = asText(value);
		else throw invalidFieldError(section, field);
	}
	return patch;
}

/** Removes one entry in place (the array belongs to the cloned document). */
function removeInArray(
	items: Array<TimelineItem | FreeformItem>,
	index: number,
): void {
	items.splice(index, 1);
}

/** Moves one entry in place; the target is clamped by the caller. */
function moveInArray(
	items: Array<TimelineItem | FreeformItem>,
	from: number,
	to: number,
): void {
	const [item] = items.splice(from, 1);
	items.splice(clampIndex(to, items.length), 0, item);
}

export type NormalizeResult =
	| { ok: true; data: ResumeData; warnings: string[] }
	| { ok: false; error: string };

/** Reads the sections of an already-valid resume JSON string, for warning text only. */
function readRawSections(rawJson: string): unknown[] | null {
	try {
		const parsed: unknown = JSON.parse(rawJson);
		const sections = toRecord(parsed)?.sections;
		return Array.isArray(sections) ? sections : null;
	} catch {
		return null;
	}
}

/**
 * Explains what the normalizer changed. parseResumeJson only reports failure,
 * so the warnings fill the gap: dropped sections and duplicate ids it renamed.
 */
function normalizationWarnings(rawJson: string, data: ResumeData): string[] {
	const warnings: string[] = [];
	const rawSections = readRawSections(rawJson);
	if (!rawSections) return warnings;

	const dropped = rawSections.length - data.sections.length;
	if (dropped > 0) {
		warnings.push(
			`Dropped ${dropped} ${dropped === 1 ? "section" : "sections"} that had no usable "type" or "id". A section needs type "timeline" or "freeform" and an id (or a title to build one from).`,
		);
	}

	const counts = new Map<string, number>();
	for (const rawSection of rawSections) {
		const id = toRecord(rawSection)?.id;
		if (typeof id === "string" && id) counts.set(id, (counts.get(id) ?? 0) + 1);
	}
	for (const [base, count] of counts) {
		if (count < 2) continue;
		const renamed = data.sections
			.map((section) => section.id)
			.filter((id) => id !== base && id.startsWith(`${base}-`));
		if (renamed.length === 0) continue;
		warnings.push(
			`Duplicate section id "${base}" was renamed to ${renamed.map((id) => `"${id}"`).join(", ")} so ids stay unique.`,
		);
	}
	return warnings;
}

/**
 * Accepts unknown (an object or a JSON string) and normalizes it with
 * parseResumeJson, adding warnings for the parts that were dropped or repaired.
 */
export function normalizeResume(input: unknown): NormalizeResult {
	let rawJson: string;
	if (typeof input === "string") {
		rawJson = input;
	} else {
		if (typeof input !== "object" || input === null) {
			return {
				ok: false,
				error: `Expected a resume JSON object or a JSON string containing one; received ${describeValue(input)}. Pass the document itself, or its JSON text, e.g. {"basics": {...}, "sections": [...]}.`,
			};
		}
		try {
			rawJson = JSON.stringify(input);
		} catch {
			return {
				ok: false,
				error:
					"The resume object could not be serialized to JSON (is it circular?). Pass plain JSON data.",
			};
		}
	}
	if (typeof rawJson !== "string") {
		return {
			ok: false,
			error:
				"Expected a resume JSON object or a JSON string containing one; the value serialized to nothing.",
		};
	}

	const result = parseResumeJson(rawJson);
	if (!result.ok) return { ok: false, error: result.error };
	return {
		ok: true,
		data: result.data,
		warnings: normalizationWarnings(rawJson, result.data),
	};
}

/** New blank resume; mirrors emptyResumeData() plus the optional header fields. */
export function newResume(
	input: { name?: string; title?: string } = {},
): ResumeData {
	const base = emptyResumeData();
	const name = asText(input.name);
	const title = asText(input.title);
	return {
		basics: {
			...base.basics,
			name,
			...(title ? { title } : {}),
		},
		sections: base.sections,
	};
}

export interface ResumeOutlineItem {
	/** Zero-based position inside the section; use it as the entry index. */
	index: number;
	/** One-line identity: '"Role @ Organization"' or the freeform label. */
	label: string;
}

export interface ResumeOutlineSection {
	id: string;
	title: string;
	type: "timeline" | "freeform";
	enabled: boolean;
	itemCount: number;
	items: ResumeOutlineItem[];
}

export interface ResumeOutline {
	basics: {
		name: string;
		title: string;
		email: string;
		phone: string;
		location: string;
		linkCount: number;
		summary: string;
	};
	sections: ResumeOutlineSection[];
	counts: {
		sections: number;
		enabledSections: number;
		items: number;
		highlights: number;
	};
}

interface OutlineCounts {
	items: number;
	highlights: number;
}

function timelineItemLabel(item: TimelineItem): string {
	const role = asText(item.role);
	const organization = asText(item.organization);
	if (role && organization) return `${role} @ ${organization}`;
	return role || organization || "(untitled entry)";
}

function freeformItemLabel(item: FreeformItem): string {
	const label = asText(item.label).trim();
	if (label) return label;
	const text = asText(item.text).trim().replace(/\s+/g, " ");
	if (!text) return "(untitled entry)";
	return text.length > 60 ? `${text.slice(0, 57)}...` : text;
}

function outlineSection(
	section: ResumeSection,
	counts: OutlineCounts,
): ResumeOutlineSection {
	if (section.type === "timeline") {
		counts.items += section.items.length;
		counts.highlights += section.items.reduce(
			(total, item) => total + item.highlights.length,
			0,
		);
		return {
			id: section.id,
			title: section.title,
			type: "timeline",
			enabled: isSectionEnabled(section),
			itemCount: section.items.length,
			items: section.items.map((item, index) => ({
				index,
				label: timelineItemLabel(item),
			})),
		};
	}
	counts.items += section.items.length;
	return {
		id: section.id,
		title: section.title,
		type: "freeform",
		enabled: isSectionEnabled(section),
		itemCount: section.items.length,
		items: section.items.map((item, index) => ({
			index,
			label: freeformItemLabel(item),
		})),
	};
}

/** Compact, token-cheap outline an agent can read instead of the whole document. */
export function outlineResume(data: ResumeData): ResumeOutline {
	const counts: OutlineCounts = { items: 0, highlights: 0 };
	const sections = data.sections.map((section) =>
		outlineSection(section, counts),
	);
	return {
		basics: {
			name: data.basics.name,
			title: data.basics.title ?? "",
			email: data.basics.email,
			phone: data.basics.phone,
			location: data.basics.location,
			linkCount: data.basics.links.length,
			summary: data.basics.summary,
		},
		sections,
		counts: {
			sections: sections.length,
			enabledSections: sections.filter((section) => section.enabled).length,
			items: counts.items,
			highlights: counts.highlights,
		},
	};
}

export interface BasicsPatch {
	name?: string;
	phone?: string;
	email?: string;
	location?: string;
	title?: string;
	summary?: string;
	links?: { label: string; url: string }[];
}

function toLink(value: unknown): { label: string; url: string } {
	const record = toRecord(value);
	return {
		label: asText(record?.label),
		url: asText(record?.url),
	};
}

/** Merges only the provided header fields; a "" title removes the optional headline. */
export function updateBasics(data: ResumeData, patch: BasicsPatch): ResumeData {
	const next = cloneResume(data);
	const basics = next.basics;
	if (patch.name !== undefined) basics.name = asText(patch.name);
	if (patch.phone !== undefined) basics.phone = asText(patch.phone);
	if (patch.email !== undefined) basics.email = asText(patch.email);
	if (patch.location !== undefined) basics.location = asText(patch.location);
	if (patch.summary !== undefined) basics.summary = asText(patch.summary);
	if (patch.title !== undefined) {
		const title = asText(patch.title);
		if (title === "") delete basics.title;
		else basics.title = title;
	}
	if (patch.links !== undefined) {
		if (!Array.isArray(patch.links)) {
			throw new ResumeOpError(
				`"links" must be an array of { label, url } objects. Received ${describeValue(patch.links)}.`,
			);
		}
		basics.links = patch.links.map(toLink);
	}
	return next;
}

/**
 * Adds a section. The id is the caller's id or a slug of the title, suffixed
 * -2, -3... on collision; the position is clamped into range (default append).
 */
export function addSection(
	data: ResumeData,
	input: {
		id?: string;
		title: string;
		type: "timeline" | "freeform";
		position?: number;
	},
): ResumeData {
	const next = cloneResume(data);
	const title = asText(input.title).trim();
	if (!title) {
		throw new ResumeOpError(
			'A section needs a non-empty title, e.g. "Projects", "Skills" or "Certifications".',
		);
	}
	if (input.type !== "timeline" && input.type !== "freeform") {
		throw new ResumeOpError(
			`Section type must be "timeline" or "freeform", received ${describeValue(input.type)}. Use "timeline" for dated entries and "freeform" for label/text entries.`,
		);
	}
	const baseId = asText(input.id).trim() || slugify(title, "section");
	const id = uniqueSectionId(next, baseId);
	const section: ResumeSection =
		input.type === "timeline"
			? { id, title, type: "timeline", enabled: true, items: [] }
			: { id, title, type: "freeform", enabled: true, items: [] };
	const position =
		input.position === undefined
			? next.sections.length
			: clampIndex(input.position, next.sections.length);
	next.sections.splice(position, 0, section);
	return next;
}

/** Renames a section and/or toggles its visibility. */
export function updateSection(
	data: ResumeData,
	input: { sectionId: string; title?: string; enabled?: boolean },
): ResumeData {
	const next = cloneResume(data);
	const section = requireSection(next, input.sectionId);
	if (input.title !== undefined) {
		const title = asText(input.title).trim();
		if (!title) {
			throw new ResumeOpError(
				'A section title cannot be empty. Pass a heading such as "Projects" or "Awards".',
			);
		}
		section.title = title;
	}
	if (input.enabled !== undefined) {
		if (typeof input.enabled !== "boolean") {
			throw new ResumeOpError(
				`"enabled" must be true (visible) or false (hidden); received ${describeValue(input.enabled)}.`,
			);
		}
		section.enabled = input.enabled;
	}
	return next;
}

/** Removes a section and its entries. */
export function removeSection(data: ResumeData, sectionId: string): ResumeData {
	const next = cloneResume(data);
	const section = requireSection(next, sectionId);
	next.sections.splice(next.sections.indexOf(section), 1);
	return next;
}

/** Moves a section; the target position is clamped into the valid range. */
export function moveSection(
	data: ResumeData,
	input: { sectionId: string; position: number },
): ResumeData {
	const next = cloneResume(data);
	const section = requireSection(next, input.sectionId);
	next.sections.splice(next.sections.indexOf(section), 1);
	next.sections.splice(
		clampIndex(input.position, next.sections.length),
		0,
		section,
	);
	return next;
}

/**
 * Adds one entry. The entry must match the section type: a freeform item on a
 * timeline section (or the reverse) is a ResumeOpError. The index defaults to
 * append and must be an insert position (0..itemCount).
 */
export function addItem(
	data: ResumeData,
	input: {
		sectionId: string;
		index?: number;
		item: TimelineItem | FreeformItem;
	},
): ResumeData {
	const next = cloneResume(data);
	const section = requireSection(next, input.sectionId);
	if (input.index !== undefined) assertInsertIndex(section, input.index);
	const index = input.index ?? section.items.length;
	if (section.type === "timeline") {
		section.items.splice(index, 0, toTimelineItem(input.item, section));
	} else {
		section.items.splice(index, 0, toFreeformItem(input.item, section));
	}
	return next;
}

/**
 * Merges a patch into one entry. Only fields valid for the section's item type
 * are accepted; the patch is merged, never used to replace the entry.
 */
export function updateItem(
	data: ResumeData,
	input: {
		sectionId: string;
		index: number;
		patch: Partial<TimelineItem> | Partial<FreeformItem>;
	},
): ResumeData {
	const next = cloneResume(data);
	const section = requireSection(next, input.sectionId);
	assertItemIndex(section, input.index);
	const record = toRecord(input.patch);
	if (!record) {
		throw new ResumeOpError(
			`The patch for entry ${input.index} of section "${section.id}" must be an object of fields to change. Received ${describeValue(input.patch)}.`,
		);
	}
	if (section.type === "timeline") {
		const current = section.items[input.index];
		section.items[input.index] = {
			...current,
			...toTimelinePatch(record, section),
		};
	} else {
		const current = section.items[input.index];
		section.items[input.index] = {
			...current,
			...toFreeformPatch(record, section),
		};
	}
	return next;
}

/** Removes one entry from a section. */
export function removeItem(
	data: ResumeData,
	input: { sectionId: string; index: number },
): ResumeData {
	const next = cloneResume(data);
	const section = requireSection(next, input.sectionId);
	assertItemIndex(section, input.index);
	removeInArray(section.items, input.index);
	return next;
}

/**
 * Moves one entry inside its section. `from` must be an existing entry;
 * `to` is clamped into 0..itemCount-1.
 */
export function moveItem(
	data: ResumeData,
	input: { sectionId: string; from: number; to: number },
): ResumeData {
	const next = cloneResume(data);
	const section = requireSection(next, input.sectionId);
	assertItemIndex(section, input.from);
	moveInArray(section.items, input.from, input.to);
	return next;
}

export type ResumeOperation =
	| { op: "update_basics"; patch: BasicsPatch }
	| {
			op: "add_section";
			id?: string;
			title: string;
			type: "timeline" | "freeform";
			position?: number;
	  }
	| {
			op: "update_section";
			sectionId: string;
			title?: string;
			enabled?: boolean;
	  }
	| { op: "remove_section"; sectionId: string }
	| { op: "move_section"; sectionId: string; position: number }
	| {
			op: "add_item";
			sectionId: string;
			index?: number;
			item: TimelineItem | FreeformItem;
	  }
	| {
			op: "update_item";
			sectionId: string;
			index: number;
			patch: Partial<TimelineItem> | Partial<FreeformItem>;
	  }
	| { op: "remove_item"; sectionId: string; index: number }
	| { op: "move_item"; sectionId: string; from: number; to: number };

function opName(operation: ResumeOperation): string {
	const candidate = (operation as { op?: unknown }).op;
	return typeof candidate === "string" ? candidate : "unknown";
}

function applyOperation(
	data: ResumeData,
	operation: ResumeOperation,
): ResumeData {
	switch (operation.op) {
		case "update_basics":
			return updateBasics(data, operation.patch);
		case "add_section":
			return addSection(data, {
				id: operation.id,
				title: operation.title,
				type: operation.type,
				position: operation.position,
			});
		case "update_section":
			return updateSection(data, {
				sectionId: operation.sectionId,
				title: operation.title,
				enabled: operation.enabled,
			});
		case "remove_section":
			return removeSection(data, operation.sectionId);
		case "move_section":
			return moveSection(data, {
				sectionId: operation.sectionId,
				position: operation.position,
			});
		case "add_item":
			return addItem(data, {
				sectionId: operation.sectionId,
				index: operation.index,
				item: operation.item,
			});
		case "update_item":
			return updateItem(data, {
				sectionId: operation.sectionId,
				index: operation.index,
				patch: operation.patch,
			});
		case "remove_item":
			return removeItem(data, {
				sectionId: operation.sectionId,
				index: operation.index,
			});
		case "move_item":
			return moveItem(data, {
				sectionId: operation.sectionId,
				from: operation.from,
				to: operation.to,
			});
		default:
			throw new ResumeOpError(
				`Unknown operation "${opName(operation)}". Supported operations: ${SUPPORTED_OPERATIONS.join(", ")}.`,
			);
	}
}

function count(value: number, singular: string, plural: string): string {
	return `${value} ${value === 1 ? singular : plural}`;
}

/** One log line for a successful operation, derived from before/after documents. */
function describeOperation(
	operation: ResumeOperation,
	before: ResumeData,
	after: ResumeData,
): string {
	switch (operation.op) {
		case "update_basics": {
			const fields = Object.keys(operation.patch).filter(
				(field) =>
					(operation.patch as Record<string, unknown>)[field] !== undefined,
			);
			return `update_basics: changed ${fields.join(", ") || "no fields"}.`;
		}
		case "add_section": {
			const added = after.sections.find(
				(section) =>
					!before.sections.some((existing) => existing.id === section.id),
			);
			const position = added ? after.sections.indexOf(added) : -1;
			return `add_section: added "${added?.title ?? operation.title}" (${added?.type ?? operation.type}) as id "${added?.id ?? ""}" at position ${position}.`;
		}
		case "update_section": {
			const previous = findSection(before, operation.sectionId);
			const updated = findSection(after, operation.sectionId);
			if (!updated)
				return `update_section: "${operation.sectionId}" was not found.`;
			const changes: string[] = [];
			if (previous && previous.title !== updated.title) {
				changes.push(`title -> "${updated.title}"`);
			}
			if (
				previous &&
				isSectionEnabled(previous) !== isSectionEnabled(updated)
			) {
				changes.push(`enabled=${String(updated.enabled)}`);
			}
			return `update_section: ${changes.join(", ") || "no changes"} in section "${operation.sectionId}".`;
		}
		case "remove_section": {
			const removed = findSection(before, operation.sectionId);
			return `remove_section: removed "${removed?.title ?? operation.sectionId}" (id "${operation.sectionId}", ${count(removed?.items.length ?? 0, "entry", "entries")}).`;
		}
		case "move_section": {
			const from = before.sections.findIndex(
				(section) => section.id === operation.sectionId,
			);
			const to = after.sections.findIndex(
				(section) => section.id === operation.sectionId,
			);
			return `move_section: moved "${operation.sectionId}" from position ${from} to ${to}.`;
		}
		case "add_item": {
			const section = findSection(after, operation.sectionId);
			const entryCount = section?.items.length ?? 0;
			return `add_item: added an entry to section "${operation.sectionId}" at index ${operation.index ?? Math.max(0, entryCount - 1)} (now ${count(entryCount, "entry", "entries")}).`;
		}
		case "update_item": {
			const fields = Object.keys(operation.patch).filter(
				(field) =>
					(operation.patch as Record<string, unknown>)[field] !== undefined,
			);
			return `update_item: updated entry ${operation.index} of section "${operation.sectionId}" (${fields.join(", ") || "no fields"}).`;
		}
		case "remove_item":
			return `remove_item: removed entry ${operation.index} from section "${operation.sectionId}".`;
		case "move_item": {
			const section = findSection(before, operation.sectionId);
			const max = Math.max(0, (section?.items.length ?? 1) - 1);
			return `move_item: moved entry ${operation.from} -> ${clampIndex(operation.to, max)} in section "${operation.sectionId}".`;
		}
		default:
			return `${opName(operation)}: applied.`;
	}
}

/**
 * Applies operations in order on a clone of `data`; returns the new document
 * plus one log line per operation. Throws ResumeOpError on the first invalid
 * operation (failing the whole batch, since nothing partial is returned).
 */
export function applyOperations(
	data: ResumeData,
	operations: ResumeOperation[],
): { data: ResumeData; log: string[] } {
	if (!Array.isArray(operations)) {
		throw new ResumeOpError(
			'"operations" must be an array of operation objects, e.g. [{ "op": "update_basics", "patch": { "name": "Jane Doe" } }].',
		);
	}
	let current = cloneResume(data);
	const log: string[] = [];
	for (const [position, operation] of operations.entries()) {
		if (typeof operation !== "object" || operation === null) {
			throw new ResumeOpError(
				`Operation ${position + 1} must be an object with an "op" field. Received ${describeValue(operation)}.`,
			);
		}
		const before = current;
		try {
			current = applyOperation(before, operation);
		} catch (error) {
			if (error instanceof ResumeOpError) {
				throw new ResumeOpError(
					`Operation ${position + 1} (${opName(operation)}) failed: ${error.message}`,
				);
			}
			throw error;
		}
		log.push(
			`${position + 1}. ${describeOperation(operation, before, current)}`,
		);
	}
	return { data: current, log };
}
