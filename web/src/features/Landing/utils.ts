import { PROVIDERS, SETTINGS_KEY } from "./config";
import type { Phase, SavedSettings } from "./types";

export function loadSettings(): SavedSettings {
	try {
		const raw = localStorage.getItem(SETTINGS_KEY);
		if (raw) return JSON.parse(raw) as SavedSettings;
	} catch {}
	const legacyKey = localStorage.getItem("cvbruw-openai-key");
	if (legacyKey) {
		return {
			providerId: "openai",
			apiKey: legacyKey,
			baseUrl: PROVIDERS[0].baseUrl,
			model: PROVIDERS[0].model,
		};
	}
	return {
		providerId: "openai",
		apiKey: "",
		baseUrl: PROVIDERS[0].baseUrl,
		model: PROVIDERS[0].model,
	};
}

export const phaseLabels: Record<Phase, string> = {
	idle: "",
	extracting: "Extracting text from PDF...",
	"calling-llm": "Analyzing resume with AI...",
	saving: "Saving data...",
	done: "Done!",
};
