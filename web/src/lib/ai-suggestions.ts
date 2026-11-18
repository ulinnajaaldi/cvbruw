export interface AISuggestion {
	id: string;
	/** Omit for basics fields; required for section/item suggestions. */
	sectionId?: string;
	itemId?: number;
	/**
	 * Basics: name | phone | email | location | summary.
	 * Timeline: organization | location | dateStart | dateEnd | role | highlights.
	 * Freeform: label | text.
	 */
	field: string;
	/** For highlights only: replace this bullet index when known. */
	highlightIndex?: number;
	/** For highlights only. Defaults to "replace". */
	action?: "replace" | "append";
	currentValue: string;
	suggestedValue: string;
	reason: string;
}

function isRecord(value: unknown): value is Record<string, unknown> {
	return typeof value === "object" && value !== null && !Array.isArray(value);
}

function optionalString(value: unknown): string | undefined {
	return typeof value === "string" ? value : undefined;
}

function optionalIndex(value: unknown): number | undefined {
	if (typeof value !== "number" || !Number.isInteger(value) || value < 0) {
		return undefined;
	}
	return value;
}

/**
 * Turns untrusted model output into a safe `AISuggestion[]`. Entries that
 * cannot be applied are dropped rather than trusted. Resume-shape checks
 * (does this section/item exist?) belong to `applySuggestions`.
 */
export function normalizeSuggestions(input: unknown, max = 10): AISuggestion[] {
	if (!Array.isArray(input)) return [];

	const out: AISuggestion[] = [];
	for (let index = 0; index < input.length; index++) {
		if (out.length >= max) break;

		const entry = input[index];
		if (!isRecord(entry)) continue;

		const suggestedValue = entry.suggestedValue;
		if (typeof suggestedValue !== "string" || !suggestedValue.trim()) continue;

		const field = entry.field;
		if (typeof field !== "string" || !field.trim()) continue;

		const id =
			typeof entry.id === "string" && entry.id.trim()
				? entry.id
				: `suggestion-${index}`;

		out.push({
			id,
			sectionId: optionalString(entry.sectionId),
			itemId: optionalIndex(entry.itemId),
			field,
			highlightIndex: optionalIndex(entry.highlightIndex),
			action: entry.action === "append" ? "append" : "replace",
			currentValue:
				typeof entry.currentValue === "string" ? entry.currentValue : "",
			suggestedValue,
			reason: typeof entry.reason === "string" ? entry.reason : "",
		});
	}

	return out;
}
