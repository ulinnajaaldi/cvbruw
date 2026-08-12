import {
	Code,
	Download,
	FileText,
	Server,
	Settings,
	Upload,
} from "lucide-react";
import type { ProviderPreset } from "./types";

export const SETTINGS_KEY = "cvbruw-llm-settings";

export const PROVIDERS: ProviderPreset[] = [
	{
		id: "openai",
		label: "OpenAI",
		baseUrl: "https://api.openai.com/v1",
		model: "gpt-4o-mini",
	},
	{
		id: "claude",
		label: "Claude (Anthropic)",
		baseUrl: "https://api.anthropic.com/v1",
		model: "claude-sonnet-4-20250514",
	},
	{
		id: "custom",
		label: "Custom (OpenAI-compatible)",
		baseUrl: "",
		model: "",
	},
];

export const STEPS = [
	{
		icon: FileText,
		label: "Create",
		title: "Build your resume",
		description:
			"Start from a blank template or import an existing PDF. Full editor with live preview.",
	},
	{
		icon: Settings,
		label: "Optimize",
		title: "AI-powered ATS tuning",
		description:
			"Optional: apply Google XYZ bullets, quantified impact, and standard headers the parsers demand.",
	},
	{
		icon: Download,
		label: "Export",
		title: "Download the PDF",
		description:
			"Single-column, clean text, zero formatting traps. Ready to submit.",
	},
];

export const SKILLS = [
	{
		icon: Code,
		name: "Frontend Refactor",
		description:
			"Restructure your resume for frontend engineering roles. Highlight systems thinking, component libraries, and UI frameworks.",
		tags: ["React", "TypeScript", "Design systems"],
	},
	{
		icon: Server,
		name: "Backend Refactor",
		description:
			"Optimize for backend and infrastructure roles. Surface scalability wins, API design, and system architecture contributions.",
		tags: ["APIs", "Databases", "Infra"],
	},
	{
		icon: Upload,
		name: "Custom Upload",
		description:
			"Provide your own job description and skill list. The AI tailors your resume to that exact role and company.",
		tags: ["Job-specific", "Custom prompts"],
	},
];

export const PRIVACY_ITEMS = [
	{ label: "IndexedDB", description: "Local storage only" },
	{ label: "Bring Your Own Key", description: "Your API key, your calls" },
	{ label: "No accounts", description: "No sign-up required" },
	{ label: "Open source", description: "Audit the code yourself" },
];

export const PRIVACY_NODES = [
	{ label: "PDF", sub: "Your file" },
	{ label: "Browser", sub: "Processed locally" },
	{ label: "You", sub: "Download result" },
];
