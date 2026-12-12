import {
	Briefcase,
	Code,
	Download,
	FileDown,
	FileText,
	ListTree,
	type LucideIcon,
	PenLine,
	Server,
	ShieldCheck,
	Target,
} from "lucide-react";
import type { ProviderPreset } from "./types";

export const SETTINGS_KEY = "cvbruw-llm-settings";

export const REPO_URL = "https://github.com/ulinnajaaldi/cvbruw";

export const MCP_DOCS_URL = `${REPO_URL}/blob/main/docs/mcp.md`;

/** Shown before hydration; the client swaps in the current origin. */
export const MCP_FALLBACK_ORIGIN = "https://cvbrew.potaru.tech";
export const MCP_LOCAL_COMMAND = "bun run mcp";

export const MCP_CLIENTS = [
	"Claude Code",
	"Claude Desktop",
	"Cursor",
	"VS Code",
];

export interface McpCapability {
	icon: LucideIcon;
	title: string;
	description: string;
}

export const MCP_CAPABILITIES: McpCapability[] = [
	{
		icon: PenLine,
		title: "Draft and rewrite bullets",
		description:
			"Turn rough notes or a job description into quantified, one-line achievements.",
	},
	{
		icon: ListTree,
		title: "Edit the structure",
		description:
			"Add sections, reorder entries, hide sections. Every tool returns the whole document.",
	},
	{
		icon: ShieldCheck,
		title: "Run the ATS check",
		description:
			"The same deterministic checks the editor runs, returned as fixable issues.",
	},
	{
		icon: Target,
		title: "Match a job description",
		description:
			"Keyword coverage against a posting, so the agent sees the evidence gaps.",
	},
	{
		icon: FileDown,
		title: "Export or hand off",
		description:
			"Render the PDF, or return a link that opens the resume in this editor.",
	},
];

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
		label: "Custom",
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
			"Start from a blank template or import an existing PDF. Full editor with live, print-accurate preview.",
	},
	{
		icon: ShieldCheck,
		label: "Check",
		title: "ATS check + AI tuning",
		description:
			"Run a local ATS check for structure, dates, and page length. Optional AI rewrites follow the XYZ formula: achievement, measurable result, and how you did it.",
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
		modeId: "frontend-resume-refactor",
		name: "Frontend resume",
		description:
			"Restructure your resume for frontend engineering roles. Highlight systems thinking, component libraries, and UI frameworks.",
		tags: ["React", "TypeScript", "Design systems"],
	},
	{
		icon: Server,
		modeId: "backend-fullstack-resume-refactor",
		name: "Backend / full-stack",
		description:
			"Optimize for backend and infrastructure roles. Surface scalability wins, API design, and system architecture contributions.",
		tags: ["APIs", "Databases", "Infra"],
	},
	{
		icon: Briefcase,
		modeId: "tailor-job",
		name: "Tailor to a job",
		description:
			"Paste a job description and see keyword coverage. The AI tailors your resume to that exact role and company.",
		tags: ["Job-specific", "Keyword coverage"],
	},
];

export interface PrivacyItem {
	label: string;
	description: string;
	href?: string;
}

export const PRIVACY_ITEMS: PrivacyItem[] = [
	{
		label: "Browser storage",
		description: "Resumes live in IndexedDB on this device, not in an account.",
	},
	{ label: "No accounts", description: "No sign-up, no tracking profile." },
	{
		label: "Bring your own AI key",
		description:
			"Stored locally and sent only when you run an AI request, so your provider bills you directly.",
	},
	{
		label: "Open source",
		description: "Audit every request yourself on GitHub.",
		href: REPO_URL,
	},
];

export interface PrivacyFlow {
	label: string;
	hint: string;
	nodes: { label: string; sub: string }[];
}

export const PRIVACY_FLOWS: PrivacyFlow[] = [
	{
		label: "Stored on your device",
		hint: "No account. No copy in a database.",
		nodes: [
			{ label: "PDF", sub: "Your file" },
			{ label: "Browser", sub: "IndexedDB" },
			{ label: "You", sub: "Edit anytime" },
		],
	},
	{
		label: "Only when you ask",
		hint: "For one request, then discarded.",
		nodes: [
			{ label: "Browser", sub: "Your content" },
			{ label: "CVBRUW server", sub: "Stateless relay" },
			{ label: "AI provider", sub: "Your key, your bill" },
		],
	},
];
