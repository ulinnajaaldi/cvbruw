import type { ResumeData } from "./types";
import { isSectionEnabled } from "./types";

export type AtsSeverity = "error" | "warning" | "info";

export interface AtsIssue {
	id: string;
	severity: AtsSeverity;
	message: string;
	sectionId?: string;
	itemIndex?: number;
}

const EMAIL_SHAPE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

const STANDARD_SECTION_TITLES = new Set([
	"work experience",
	"experience",
	"education",
	"education & training",
	"skills",
	"projects",
	"awards",
	"certifications",
	"summary",
	"other",
]);

const SUMMARY_MAX_CHARS = 600;
const HIGHLIGHT_MAX_CHARS = 240;

function isBlank(value: string): boolean {
	return value.trim() === "";
}

export function runAtsChecks(data: ResumeData): AtsIssue[] {
	const issues: AtsIssue[] = [];

	// --- Errors ---
	if (isBlank(data.basics.name)) {
		issues.push({
			id: "ats-error-empty-name",
			severity: "error",
			message: "Add your full name.",
		});
	}
	if (isBlank(data.basics.email)) {
		issues.push({
			id: "ats-error-empty-email",
			severity: "error",
			message: "Add an email address so recruiters can reach you.",
		});
	}
	if (
		data.sections.length > 0 &&
		data.sections.every((s) => !isSectionEnabled(s))
	) {
		issues.push({
			id: "ats-error-all-sections-hidden",
			severity: "error",
			message:
				"All sections are hidden; the PDF will contain only your header and summary.",
		});
	}
	if (data.sections.length === 0) {
		issues.push({
			id: "ats-error-no-sections",
			severity: "error",
			message: "Add at least one section before exporting.",
		});
	}

	// --- Warnings: basics ---
	if (isBlank(data.basics.phone)) {
		issues.push({
			id: "ats-warning-empty-phone",
			severity: "warning",
			message: "Add a phone number.",
		});
	}
	if (isBlank(data.basics.summary)) {
		issues.push({
			id: "ats-warning-empty-summary",
			severity: "warning",
			message: "Add a 2–3 sentence professional summary.",
		});
	}
	if (data.basics.summary.length > SUMMARY_MAX_CHARS) {
		issues.push({
			id: "ats-warning-long-summary",
			severity: "warning",
			message:
				"The summary is long; recruiters scan it in seconds. Aim for 2–3 sentences.",
		});
	}
	if (!isBlank(data.basics.email) && !EMAIL_SHAPE.test(data.basics.email)) {
		issues.push({
			id: "ats-warning-malformed-email",
			severity: "warning",
			message: "The email address looks malformed.",
		});
	}

	// --- Warnings: sections ---
	const visibleSectionIndices: number[] = [];
	for (let i = 0; i < data.sections.length; i++) {
		if (!isSectionEnabled(data.sections[i])) continue;
		visibleSectionIndices.push(i);
	}

	for (const i of visibleSectionIndices) {
		const section = data.sections[i];

		if (section.items.length === 0) {
			issues.push({
				id: `ats-warning-empty-section-${section.id}`,
				severity: "warning",
				message: `"${section.title}" has no entries.`,
				sectionId: section.id,
			});
		}

		for (const j of visibleSectionIndices) {
			if (j >= i) break;
			const other = data.sections[j];
			if (
				other.title.trim().toLowerCase() === section.title.trim().toLowerCase()
			) {
				issues.push({
					id: `ats-warning-duplicate-section-${section.id}`,
					severity: "warning",
					message: `Two sections are both titled "${section.title}".`,
					sectionId: section.id,
				});
				break;
			}
		}

		if (section.type !== "timeline") continue;

		for (let itemIndex = 0; itemIndex < section.items.length; itemIndex++) {
			const item = section.items[itemIndex];

			if (isBlank(item.organization)) {
				issues.push({
					id: `ats-warning-missing-organization-${section.id}-${itemIndex}`,
					severity: "warning",
					message: `"${section.title}" entry ${itemIndex + 1} has no organization.`,
					sectionId: section.id,
					itemIndex,
				});
			}
			if (isBlank(item.role)) {
				issues.push({
					id: `ats-warning-missing-role-${section.id}-${itemIndex}`,
					severity: "warning",
					message: `"${section.title}" entry ${itemIndex + 1} has no role/title.`,
					sectionId: section.id,
					itemIndex,
				});
			}
			if (isBlank(item.dateStart) || isBlank(item.dateEnd)) {
				issues.push({
					id: `ats-warning-incomplete-dates-${section.id}-${itemIndex}`,
					severity: "warning",
					message: `"${section.title}" entry ${itemIndex + 1} has incomplete dates.`,
					sectionId: section.id,
					itemIndex,
				});
			}
			const hasBullet = item.highlights.some((h) => !isBlank(h));
			if (!hasBullet) {
				issues.push({
					id: `ats-warning-no-bullets-${section.id}-${itemIndex}`,
					severity: "warning",
					message: `"${section.title}" entry ${itemIndex + 1} has no bullet points.`,
					sectionId: section.id,
					itemIndex,
				});
			}

			for (
				let highlightIndex = 0;
				highlightIndex < item.highlights.length;
				highlightIndex++
			) {
				const highlight = item.highlights[highlightIndex];
				if (highlight.length > HIGHLIGHT_MAX_CHARS) {
					issues.push({
						id: `ats-warning-long-highlight-${section.id}-${itemIndex}-${highlightIndex}`,
						severity: "warning",
						message: `"${section.title}" entry ${itemIndex + 1} has a highlight that is very long; aim for one line per bullet.`,
						sectionId: section.id,
						itemIndex,
					});
				}
			}
		}
	}

	// --- Info ---
	if (isBlank(data.basics.location)) {
		issues.push({
			id: "ats-info-empty-location",
			severity: "info",
			message: "Consider adding a location.",
		});
	}
	for (const i of visibleSectionIndices) {
		const section = data.sections[i];
		if (!STANDARD_SECTION_TITLES.has(section.title.trim().toLowerCase())) {
			issues.push({
				id: `ats-info-custom-section-${section.id}`,
				severity: "info",
				message: `Custom section header '${section.title}'; some parsers only recognize standard headers.`,
				sectionId: section.id,
			});
		}
	}

	return issues;
}
