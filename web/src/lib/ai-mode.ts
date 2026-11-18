const PREFERRED_SKILL_KEY = "cvbruw-preferred-skill";
const PENDING_AI_MODE_KEY = "cvbruw-pending-ai-mode";

export const TAILOR_JOB_MODE = "tailor-job";

export function getPreferredSkillId(): string | null {
	try {
		return localStorage.getItem(PREFERRED_SKILL_KEY);
	} catch {
		return null;
	}
}

export function setPreferredSkillId(id: string): void {
	try {
		localStorage.setItem(PREFERRED_SKILL_KEY, id);
	} catch {}
}

export function setPendingAiMode(mode: string): void {
	try {
		localStorage.setItem(PENDING_AI_MODE_KEY, mode);
	} catch {}
}

export function consumePendingAiMode(): string | null {
	try {
		const mode = localStorage.getItem(PENDING_AI_MODE_KEY);
		if (mode) localStorage.removeItem(PENDING_AI_MODE_KEY);
		return mode;
	} catch {
		return null;
	}
}

export function clearPendingAiMode(): void {
	try {
		localStorage.removeItem(PENDING_AI_MODE_KEY);
	} catch {}
}
