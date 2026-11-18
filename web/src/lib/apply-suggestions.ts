import type { AISuggestion } from "./ai-suggestions";
import type {
	FreeformItem,
	FreeformSection,
	ResumeBasics,
	ResumeData,
	TimelineItem,
	TimelineSection,
} from "./types";

export interface ApplyResult {
	data: ResumeData;
	applied: number;
	skipped: Array<{ id: string; reason: string }>;
}

const BASICS_FIELDS = new Set([
	"name",
	"phone",
	"email",
	"location",
	"summary",
]);

const TIMELINE_STRING_FIELDS = new Set([
	"organization",
	"location",
	"dateStart",
	"dateEnd",
	"role",
]);

const FREEFORM_FIELDS = new Set(["label", "text"]);

function replaceAt<T>(arr: T[], index: number, value: T): T[] {
	return arr.map((item, i) => (i === index ? value : item));
}

function applyTimelineSuggestion(
	section: TimelineSection,
	suggestion: AISuggestion,
): TimelineSection | string {
	const itemIndex = suggestion.itemId;
	if (itemIndex === undefined) return "item not found";
	const item = section.items[itemIndex];
	if (!item) return "item not found";

	if (suggestion.field === "highlights") {
		let highlights: string[];
		if (suggestion.action === "append") {
			highlights = [...item.highlights, suggestion.suggestedValue];
		} else if (
			suggestion.highlightIndex !== undefined &&
			suggestion.highlightIndex < item.highlights.length
		) {
			highlights = replaceAt(
				item.highlights,
				suggestion.highlightIndex,
				suggestion.suggestedValue,
			);
		} else {
			const matchIndex = item.highlights.indexOf(suggestion.currentValue);
			if (matchIndex === -1) return "current value not found";
			highlights = replaceAt(
				item.highlights,
				matchIndex,
				suggestion.suggestedValue,
			);
		}

		const updated: TimelineItem = { ...item, highlights };
		return { ...section, items: replaceAt(section.items, itemIndex, updated) };
	}

	if (!TIMELINE_STRING_FIELDS.has(suggestion.field)) {
		return "unsupported field";
	}

	const field = suggestion.field as
		| "organization"
		| "location"
		| "dateStart"
		| "dateEnd"
		| "role";
	const updated: TimelineItem = {
		...item,
		[field]: suggestion.suggestedValue,
	} as TimelineItem;
	return { ...section, items: replaceAt(section.items, itemIndex, updated) };
}

function applyFreeformSuggestion(
	section: FreeformSection,
	suggestion: AISuggestion,
): FreeformSection | string {
	const itemIndex = suggestion.itemId;
	if (itemIndex === undefined) return "item not found";
	const item = section.items[itemIndex];
	if (!item) return "item not found";

	if (!FREEFORM_FIELDS.has(suggestion.field)) return "unsupported field";

	const field = suggestion.field as "label" | "text";
	const updated: FreeformItem = { ...item, [field]: suggestion.suggestedValue };
	return { ...section, items: replaceAt(section.items, itemIndex, updated) };
}

/**
 * Applies suggestions in order against live data. Never mutates the input:
 * every touched basics object, section, item and highlights array is copied.
 * Suggestions that cannot be resolved are reported instead of silently
 * dropped, so the UI can tell the user what did not happen.
 */
export function applySuggestions(
	data: ResumeData,
	suggestions: AISuggestion[],
): ApplyResult {
	let current = data;
	let applied = 0;
	const skipped: Array<{ id: string; reason: string }> = [];

	for (const suggestion of suggestions) {
		if (suggestion.sectionId === undefined) {
			if (!BASICS_FIELDS.has(suggestion.field)) {
				skipped.push({ id: suggestion.id, reason: "unsupported basics field" });
				continue;
			}

			const field = suggestion.field as keyof Pick<
				ResumeBasics,
				"name" | "phone" | "email" | "location" | "summary"
			>;
			current = {
				...current,
				basics: { ...current.basics, [field]: suggestion.suggestedValue },
			};
			applied++;
			continue;
		}

		const sectionIndex = current.sections.findIndex(
			(section) => section.id === suggestion.sectionId,
		);
		if (sectionIndex === -1) {
			skipped.push({ id: suggestion.id, reason: "section not found" });
			continue;
		}

		const section = current.sections[sectionIndex];
		const result =
			section.type === "timeline"
				? applyTimelineSuggestion(section, suggestion)
				: applyFreeformSuggestion(section, suggestion);

		if (typeof result === "string") {
			skipped.push({ id: suggestion.id, reason: result });
			continue;
		}

		current = {
			...current,
			sections: replaceAt(current.sections, sectionIndex, result),
		};
		applied++;
	}

	return { data: current, applied, skipped };
}
