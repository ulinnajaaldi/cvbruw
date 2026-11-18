/**
 * Returns a name that does not collide with `existingNames`.
 * "Foo" -> "Foo (copy)" -> "Foo (copy 2)" -> ...
 */
export function uniqueCopyName(name: string, existingNames: string[]): string {
	const base = name.trim() || "Untitled";
	const normalizedExisting = existingNames.map((n) => n.trim().toLowerCase());

	let candidate = `${base} (copy)`;
	let counter = 2;

	while (normalizedExisting.includes(candidate.trim().toLowerCase())) {
		candidate = `${base} (copy ${counter})`;
		counter++;
	}

	return candidate;
}
