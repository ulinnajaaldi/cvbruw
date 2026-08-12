export interface ProviderPreset {
	id: string;
	label: string;
	baseUrl: string;
	model: string;
}

export interface SavedSettings {
	providerId: string;
	apiKey: string;
	baseUrl: string;
	model: string;
}

export type Phase = "idle" | "extracting" | "calling-llm" | "saving" | "done";
