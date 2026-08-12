import { Link, useRouter } from "@tanstack/react-router";
import {
	Check,
	ChevronDown,
	Code,
	Download,
	FileText,
	Menu,
	Server,
	Settings,
	Upload,
	X,
} from "lucide-react";
import { useCallback, useEffect, useRef, useState } from "react";
import { listResumes, saveResume } from "#/lib/db";
import { extractTextFromPdf } from "#/lib/extract-pdf-text";
import { extractResumeData } from "#/server/extract-resume";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
	Select,
	SelectItem,
	SelectPopup,
	SelectTrigger,
	SelectValue,
} from "@/components/ui/select";
import { Spinner } from "@/components/ui/spinner";

interface ProviderPreset {
	id: string;
	label: string;
	baseUrl: string;
	model: string;
}

const PROVIDERS: ProviderPreset[] = [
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

const SETTINGS_KEY = "cvbruw-llm-settings";

interface SavedSettings {
	providerId: string;
	apiKey: string;
	baseUrl: string;
	model: string;
}

function loadSettings(): SavedSettings {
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

type Phase = "idle" | "extracting" | "calling-llm" | "saving" | "done";

const phaseLabels: Record<Phase, string> = {
	idle: "",
	extracting: "Extracting text from PDF...",
	"calling-llm": "Analyzing resume with AI...",
	saving: "Saving data...",
	done: "Done!",
};

export default function LandingFeature() {
	const router = useRouter();
	const [phase, setPhase] = useState<Phase>("idle");
	const [error, setError] = useState<string | null>(null);
	const fileInputRef = useRef<HTMLInputElement>(null);
	const [hasResumes, setHasResumes] = useState(false);
	const [showUploadOverlay, setShowUploadOverlay] = useState(false);

	useEffect(() => {
		listResumes().then((r) => setHasResumes(r.length > 0));
	}, []);

	const processFile = useCallback(
		async (file: File) => {
			const s = loadSettings();

			if (file.type !== "application/pdf") {
				setError("Please upload a PDF file.");
				return;
			}

			if (!s.apiKey.trim()) {
				setShowUploadOverlay(true);
				return;
			}

			setError(null);
			setPhase("extracting");

			let text: string;
			try {
				text = await extractTextFromPdf(file);
			} catch {
				setError("Failed to read PDF. Try a different file.");
				setPhase("idle");
				return;
			}

			if (!text) {
				setError(
					"This PDF appears to be a scanned image. Please upload a text-based PDF.",
				);
				setPhase("idle");
				return;
			}

			setPhase("calling-llm");
			const result = await extractResumeData({
				data: {
					text,
					apiKey: s.apiKey.trim(),
					baseUrl: s.baseUrl.trim(),
					model: s.model.trim(),
				},
			});

			if (!result.success) {
				setError(result.error);
				setPhase("idle");
				return;
			}

			setPhase("saving");
			const saved = await saveResume(result.data);
			setPhase("done");
			router.navigate({ to: "/editor", search: { resumeId: saved.id } });
		},
		[router],
	);

	const handleFileSelect = useCallback(
		async (e: React.ChangeEvent<HTMLInputElement>) => {
			const file = e.target.files?.[0];
			if (file) await processFile(file);
		},
		[processFile],
	);

	const handleUploadClick = useCallback(() => {
		setError(null);
		const s = loadSettings();
		if (s.apiKey.trim()) {
			fileInputRef.current?.click();
		} else {
			setShowUploadOverlay(true);
		}
	}, []);

	return (
		<>
			<style>{`
@keyframes fadeUp {
	from { opacity: 0; transform: translateY(12px); }
	to { opacity: 1; transform: translateY(0); }
}
.animate-fade-up {
	animation: fadeUp 450ms cubic-bezier(0.23, 1, 0.32, 1) forwards;
}
.animate-delay-100 { animation-delay: 100ms; }
.animate-delay-200 { animation-delay: 200ms; }
.animate-delay-300 { animation-delay: 300ms; }
.animate-delay-400 { animation-delay: 400ms; }
.animate-delay-500 { animation-delay: 500ms; }
@media (prefers-reduced-motion: reduce) {
	.animate-fade-up {
		animation: none;
		opacity: 1;
		transform: none;
	}
}
			`}</style>
			<div className="min-h-screen bg-background">
				<Nav hasResumes={hasResumes} onUploadClick={handleUploadClick} />
				<Hero onUploadClick={handleUploadClick} />
				<HowItWorks />
				<SkillsShowcase />
				<PrivacySection />
				<CTASection onUploadClick={handleUploadClick} />
				<Footer />

				<input
					ref={fileInputRef}
					type="file"
					accept=".pdf,application/pdf"
					className="hidden"
					onChange={handleFileSelect}
				/>

				{showUploadOverlay && (
					<UploadOverlay
						onClose={() => {
							setShowUploadOverlay(false);
							setPhase("idle");
							setError(null);
						}}
						onFileReady={(file) => {
							setShowUploadOverlay(false);
							processFile(file);
						}}
						error={error}
					/>
				)}

				{phase !== "idle" && phase !== "done" && (
					<div className="fixed inset-0 z-[60] flex items-center justify-center bg-background/80 backdrop-blur-sm">
						<div className="flex flex-col items-center gap-3 rounded-xl border border-border bg-card p-8 shadow-lg">
							<Spinner className="size-8" />
							<p className="text-sm text-muted-foreground">
								{phaseLabels[phase]}
							</p>
						</div>
					</div>
				)}
			</div>
		</>
	);
}

function Nav({
	hasResumes,
	onUploadClick,
}: {
	hasResumes: boolean;
	onUploadClick: () => void;
}) {
	const [mobileOpen, setMobileOpen] = useState(false);

	return (
		<nav className="sticky top-0 z-50 border-b border-border bg-background/80 backdrop-blur-sm">
			<div className="mx-auto flex h-14 max-w-5xl items-center justify-between px-4">
				<Link to="/" className="text-lg font-bold tracking-tight">
					CVBRUW
				</Link>

				<div className="hidden items-center gap-6 md:flex">
					<a
						href="#how-it-works"
						className="text-sm text-muted-foreground transition-colors hover:text-foreground"
					>
						How it works
					</a>
					<a
						href="#privacy"
						className="text-sm text-muted-foreground transition-colors hover:text-foreground"
					>
						Privacy
					</a>
					{hasResumes && (
						<Link
							to="/editor"
							className="text-sm text-muted-foreground transition-colors hover:text-foreground"
						>
							Open resume
						</Link>
					)}
					<Button size="sm" onClick={onUploadClick}>
						Upload Resume
					</Button>
				</div>

				<button
					type="button"
					className="flex size-9 items-center justify-center rounded-lg text-muted-foreground transition-colors hover:bg-accent hover:text-foreground md:hidden"
					onClick={() => setMobileOpen(!mobileOpen)}
				>
					{mobileOpen ? <X className="size-5" /> : <Menu className="size-5" />}
				</button>
			</div>

			{mobileOpen && (
				<div className="border-t border-border bg-background px-4 pb-4 pt-2 md:hidden">
					<div className="flex flex-col gap-2">
						<button
							type="button"
							className="rounded-lg px-3 py-2 text-left text-sm text-muted-foreground transition-colors hover:bg-accent hover:text-foreground"
							onClick={() => {
								setMobileOpen(false);
								document.getElementById("how-it-works")?.scrollIntoView({ behavior: "smooth" });
							}}
						>
							How it works
						</button>
						<button
							type="button"
							className="rounded-lg px-3 py-2 text-left text-sm text-muted-foreground transition-colors hover:bg-accent hover:text-foreground"
							onClick={() => {
								setMobileOpen(false);
								document.getElementById("privacy")?.scrollIntoView({ behavior: "smooth" });
							}}
						>
							Privacy
						</button>
						{hasResumes && (
							<Link
								to="/editor"
								className="rounded-lg px-3 py-2 text-sm text-muted-foreground transition-colors hover:bg-accent hover:text-foreground"
								onClick={() => setMobileOpen(false)}
							>
								Open resume
							</Link>
						)}
						<Button
							className="w-full"
							onClick={() => {
								setMobileOpen(false);
								onUploadClick();
							}}
						>
							Upload Resume
						</Button>
					</div>
				</div>
			)}
		</nav>
	);
}

function Hero({ onUploadClick }: { onUploadClick: () => void }) {
	return (
		<section className="px-4 pb-20 pt-24 md:pt-32">
			<div className="mx-auto max-w-3xl text-center">
				<p className="opacity-0 animate-fade-up mb-4 text-xs font-semibold uppercase tracking-widest text-blue-600">
					AI-powered resume builder
				</p>
				<h1 className="opacity-0 animate-fade-up animate-delay-100 font-heading text-4xl font-bold tracking-tight md:text-5xl">
					Built for the machines that read your resume first.
				</h1>
				<p className="opacity-0 animate-fade-up animate-delay-200 mx-auto mt-6 max-w-xl text-lg text-muted-foreground">
					Your resume passes through applicant tracking systems before any human
					sees it. We optimize for both.
				</p>
				<div className="opacity-0 animate-fade-up animate-delay-300 mt-8 flex flex-col items-center justify-center gap-3 sm:flex-row">
					<Button size="lg" onClick={onUploadClick}>
						Upload Resume PDF
					</Button>
					<a
						href="#how-it-works"
						aria-label="Learn more about how CVBRUW works"
						className="inline-flex h-10 items-center justify-center rounded-md px-4 text-sm font-medium text-muted-foreground transition-colors hover:text-foreground"
					>
						Learn more
					</a>
				</div>
			</div>
		</section>
	);
}

function StepConnector() {
	return (
		<div className="hidden items-center justify-center py-4 md:flex">
			<svg
				width="48"
				height="24"
				viewBox="0 0 48 24"
				fill="none"
				aria-hidden="true"
				className="text-muted-foreground"
			>
				<line
					x1="0"
					y1="12"
					x2="36"
					y2="12"
					stroke="currentColor"
					strokeWidth="1.5"
					strokeDasharray="4 3"
				/>
				<circle cx="42" cy="12" r="4" fill="currentColor" />
			</svg>
		</div>
	);
}

function HowItWorks() {
	const steps = [
		{
			icon: FileText,
			label: "Upload",
			title: "Drop your resume",
			description:
				"We parse and extract every section automatically from your PDF.",
		},
		{
			icon: Settings,
			label: "Refine",
			title: "AI rewrites it",
			description:
				"Matched to the job description and optimized for ATS scoring.",
		},
		{
			icon: Download,
			label: "Export",
			title: "Download the PDF",
			description:
				"ATS-tested and human-readable, ready to submit.",
		},
	];

	return (
		<section
			id="how-it-works"
			className="border-t border-border px-4 py-20"
		>
			<div className="mx-auto max-w-4xl">
				<div className="mb-12 text-center">
					<h2 className="font-heading text-3xl font-bold tracking-tight md:text-4xl">
						How it works
					</h2>
					<p className="mt-3 text-muted-foreground">
						Three steps to an ATS-optimized resume.
					</p>
				</div>

				<div className="flex flex-col items-start md:flex-row md:items-start">
					{steps.map((step, i) => (
						<div key={step.label} className="contents">
							<div className="w-full md:w-auto md:flex-1">
								<div
									className={`opacity-0 animate-fade-up animate-delay-${(i + 1) * 100} mb-2 flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-blue-600`}
								>
									<step.icon className="size-4" />
									{step.label}
								</div>
								<h3
									className={`opacity-0 animate-fade-up animate-delay-${(i + 1) * 100} mb-2 text-lg font-semibold`}
								>
									{step.title}
								</h3>
								<p
									className={`opacity-0 animate-fade-up animate-delay-${(i + 1) * 100} text-sm text-muted-foreground`}
								>
									{step.description}
								</p>
								{i < steps.length - 1 && (
									<div className="my-4 border-b border-dashed border-border md:hidden" />
								)}
							</div>
							{i < steps.length - 1 && <StepConnector />}
						</div>
					))}
				</div>
			</div>
		</section>
	);
}

function SkillsShowcase() {
	const skills = [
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

	return (
		<section className="border-t border-border bg-muted/30 px-4 py-20">
			<div className="mx-auto max-w-4xl">
				<div className="mb-12 text-center">
					<h2 className="font-heading text-3xl font-bold tracking-tight md:text-4xl">
						Built-in optimization modes
					</h2>
					<p className="mt-3 text-muted-foreground">
						Choose the skill that matches your workflow.
					</p>
				</div>

				<div className="grid gap-4 sm:grid-cols-2 md:grid-cols-3">
					{skills.map((skill, i) => (
						<div
							key={skill.name}
							className={`opacity-0 animate-fade-up animate-delay-${(i + 1) * 100} rounded-xl border border-border bg-card p-6 transition-all duration-200 hover:-translate-y-0.5 hover:border-neutral-300 hover:shadow-md`}
						>
							<div className="mb-4 flex size-10 items-center justify-center rounded-lg bg-muted">
								<skill.icon className="size-5 text-muted-foreground" />
							</div>
							<h3 className="mb-2 text-base font-semibold">{skill.name}</h3>
							<p className="mb-4 text-sm leading-relaxed text-muted-foreground">
								{skill.description}
							</p>
							<div className="flex flex-wrap gap-1.5">
								{skill.tags.map((tag) => (
									<span
										key={tag}
										className="inline-block rounded-md bg-muted px-2 py-0.5 text-xs text-muted-foreground"
									>
										{tag}
									</span>
								))}
							</div>
						</div>
					))}
				</div>
			</div>
		</section>
	);
}

function PrivacySection() {
	const items = [
		{ label: "IndexedDB", description: "Local storage only" },
		{ label: "Bring Your Own Key", description: "Your API key, your calls" },
		{ label: "No accounts", description: "No sign-up required" },
		{ label: "Open source", description: "Audit the code yourself" },
	];

	const nodes = [
		{ label: "PDF", sub: "Your file" },
		{ label: "Browser", sub: "Processed locally" },
		{ label: "You", sub: "Download result" },
	];

	return (
		<section id="privacy" className="border-t border-border px-4 py-20">
			<div className="mx-auto max-w-4xl">
				<div className="mb-12 text-center">
					<h2 className="font-heading text-3xl font-bold tracking-tight md:text-4xl">
						Your data never leaves your browser
					</h2>
					<p className="mt-3 text-muted-foreground">
						Zero-server architecture. Your resume stays on your machine.
					</p>
				</div>

				<div className="grid gap-8 md:grid-cols-2">
					<div className="flex flex-col items-center justify-center rounded-xl border border-dashed border-border bg-muted/50 p-8">
						<div className="flex items-center gap-3">
							{nodes.map((node, i) => (
								<div key={node.label} className="flex items-center gap-3">
									<div className="flex flex-col items-center gap-1">
										<div className="flex size-12 items-center justify-center rounded-lg border border-border bg-card text-sm font-semibold">
											{node.label}
										</div>
										<span className="text-xs text-muted-foreground">
											{node.sub}
										</span>
									</div>
									{i < nodes.length - 1 && (
										<svg
											width="32"
											height="16"
											viewBox="0 0 32 16"
											fill="none"
											aria-hidden="true"
											className="text-muted-foreground shrink-0"
										>
											<line
												x1="0"
												y1="8"
												x2="22"
												y2="8"
												stroke="currentColor"
												strokeWidth="1.5"
												strokeDasharray="4 3"
											/>
											<polygon points="22,4 30,8 22,12" fill="currentColor" />
										</svg>
									)}
								</div>
							))}
						</div>
					</div>

					<div className="flex flex-col gap-3">
						{items.map((item, i) => (
							<div
								key={item.label}
								className={`opacity-0 animate-fade-up animate-delay-${(i + 1) * 100} flex items-start gap-3 rounded-lg border border-border bg-card p-3 transition-colors hover:bg-accent/50`}
							>
								<div className="mt-0.5 flex size-5 shrink-0 items-center justify-center rounded-full bg-emerald-100 dark:bg-emerald-900/30">
									<Check className="size-3 text-emerald-600 dark:text-emerald-400" />
								</div>
								<div>
									<p className="text-sm font-medium">{item.label}</p>
									<p className="text-xs text-muted-foreground">
										{item.description}
									</p>
								</div>
							</div>
						))}
					</div>
				</div>
			</div>
		</section>
	);
}

function CTASection({ onUploadClick }: { onUploadClick: () => void }) {
	return (
		<section className="border-t border-border bg-muted/30 px-4 py-20">
			<div className="mx-auto max-w-2xl text-center">
				<h2 className="font-heading text-3xl font-bold tracking-tight md:text-4xl">
					Ready to outsmart the ATS?
				</h2>
				<p className="mt-3 text-muted-foreground">
					Upload your resume and see what changes the machines would make.
				</p>
				<div className="mt-8">
					<Button size="lg" onClick={onUploadClick}>
						Upload Resume PDF
					</Button>
				</div>
			</div>
		</section>
	);
}

function Footer() {
	return (
		<footer className="border-t border-border px-4 py-8">
			<div className="mx-auto flex max-w-5xl flex-col items-center justify-between gap-4 sm:flex-row">
				<p className="text-xs text-muted-foreground">
					&copy; 2026 CVBRUW
				</p>
				<div className="flex gap-4">
					<a
						href="#privacy"
						className="text-xs text-muted-foreground transition-colors hover:text-foreground"
					>
						Privacy
					</a>
					<a
						href="https://github.com"
						target="_blank"
						rel="noopener noreferrer"
						className="text-xs text-muted-foreground transition-colors hover:text-foreground"
					>
						Source code
					</a>
					<a
						href="mailto:contact@cvbruw.com"
						className="text-xs text-muted-foreground transition-colors hover:text-foreground"
					>
						Contact
					</a>
				</div>
			</div>
		</footer>
	);
}

function UploadOverlay({
	onClose,
	onFileReady,
	error,
}: {
	onClose: () => void;
	onFileReady: (file: File) => void;
	error: string | null;
}) {
	const [providerId, setProviderId] = useState("openai");
	const [apiKey, setApiKey] = useState("");
	const [baseUrl, setBaseUrl] = useState(PROVIDERS[0].baseUrl);
	const [model, setModel] = useState(PROVIDERS[0].model);
	const [showAdvanced, setShowAdvanced] = useState(false);
	const fileInputRef = useRef<HTMLInputElement>(null);

	useEffect(() => {
		const s = loadSettings();
		setProviderId(s.providerId);
		setApiKey(s.apiKey);
		setBaseUrl(s.baseUrl);
		setModel(s.model);
	}, []);

	const handleProviderChange = useCallback((id: string) => {
		setProviderId(id);
		const preset = PROVIDERS.find((p) => p.id === id);
		if (preset && preset.id !== "custom") {
			setBaseUrl(preset.baseUrl);
			setModel(preset.model);
		}
	}, []);

	const handleSave = useCallback(() => {
		if (!apiKey.trim()) return;
		const settings: SavedSettings = {
			providerId,
			apiKey: apiKey.trim(),
			baseUrl: baseUrl.trim(),
			model: model.trim(),
		};
		localStorage.setItem(SETTINGS_KEY, JSON.stringify(settings));
		localStorage.removeItem("cvbruw-openai-key");
		fileInputRef.current?.click();
	}, [providerId, apiKey, baseUrl, model]);

	const handleFileChange = useCallback(
		(e: React.ChangeEvent<HTMLInputElement>) => {
			const file = e.target.files?.[0];
			if (file) {
				onFileReady(file);
			}
		},
		[onFileReady],
	);

	return (
		<div className="fixed inset-0 z-[60] flex items-center justify-center bg-background/80 backdrop-blur-sm">
			<div className="mx-4 w-full max-w-md space-y-4 rounded-xl border border-border bg-card p-6 shadow-lg">
				<div className="flex items-center justify-between">
					<h3 className="text-lg font-semibold">Configure AI Provider</h3>
					<button
						type="button"
						className="flex size-8 items-center justify-center rounded-lg text-muted-foreground transition-colors hover:bg-accent hover:text-foreground"
						onClick={onClose}
					>
						<X className="size-4" />
					</button>
				</div>

				<p className="text-sm text-muted-foreground">
					Enter your API key to process resumes. Stored locally in your browser.
				</p>

				<div className="space-y-3">
					<div className="space-y-1.5">
						<Label
							htmlFor="overlay-provider"
							className="text-xs font-medium text-muted-foreground"
						>
							Provider
						</Label>
						<Select
							value={providerId}
							onValueChange={(value) => {
								if (value) handleProviderChange(value);
							}}
						>
							<SelectTrigger id="overlay-provider">
								<SelectValue />
							</SelectTrigger>
							<SelectPopup>
								{PROVIDERS.map((p) => (
									<SelectItem key={p.id} value={p.id}>
										{p.label}
									</SelectItem>
								))}
							</SelectPopup>
						</Select>
					</div>

					<div className="space-y-1.5">
						<Label htmlFor="overlay-api-key" className="gap-1.5 text-xs font-medium text-muted-foreground">
							API Key
						</Label>
						<Input
							id="overlay-api-key"
							type="password"
							placeholder="sk-..."
							value={apiKey}
							onChange={(e) => setApiKey(e.target.value)}
							onKeyDown={(e) => {
								if (e.key === "Enter") handleSave();
							}}
						/>
					</div>

					<button
						type="button"
						className="flex items-center gap-1.5 text-xs text-muted-foreground transition-colors hover:text-foreground"
						onClick={() => setShowAdvanced(!showAdvanced)}
					>
						<Settings className="size-3" />
						Advanced settings
						<ChevronDown
							className={`size-3 transition-transform ${showAdvanced ? "rotate-180" : ""}`}
						/>
					</button>

					{showAdvanced && (
						<div className="space-y-2 rounded-lg border border-border p-3">
							<div className="space-y-1">
								<Label
									htmlFor="overlay-base-url"
									className="text-xs font-medium text-muted-foreground"
								>
									Base URL
								</Label>
								<Input
									id="overlay-base-url"
									value={baseUrl}
									onChange={(e) => setBaseUrl(e.target.value)}
									placeholder="https://api.openai.com/v1"
								/>
								<p className="text-xs text-muted-foreground">
									https://domain.com/v1 — /chat/completions or /messages
									appended automatically
								</p>
							</div>
							<div className="space-y-1">
								<Label
									htmlFor="overlay-model"
									className="text-xs font-medium text-muted-foreground"
								>
									Model
								</Label>
								<Input
									id="overlay-model"
									value={model}
									onChange={(e) => setModel(e.target.value)}
									placeholder="gpt-4o-mini"
								/>
							</div>
						</div>
					)}
				</div>

				{error && (
					<p className="rounded-lg border border-destructive/20 bg-destructive/10 p-3 text-sm text-destructive">
						{error}
					</p>
				)}

				<Button className="w-full" onClick={handleSave} disabled={!apiKey.trim()}>
					Save &amp; Upload
				</Button>

				<input
					ref={fileInputRef}
					type="file"
					accept=".pdf,application/pdf"
					className="hidden"
					onChange={handleFileChange}
				/>
			</div>
		</div>
	);
}
