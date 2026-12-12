import { useRouter } from "@tanstack/react-router";
import { useCallback, useEffect, useRef, useState } from "react";
import { Spinner } from "#/components/ui/spinner";
import { toastManager } from "#/components/ui/toast";
import { CreateResumeDialog } from "#/features/Home/sections/create-resume-dialog";
import { clearPendingAiMode, setPendingAiMode } from "#/lib/ai-mode";
import { listResumes, saveResume } from "#/lib/db";
import { extractTextFromPdf } from "#/lib/extract-pdf-text";
import { parseResumeJson } from "#/lib/resume-io";
import sampleData from "#/lib/sample-resume-data.json";
import type { ResumeData } from "#/lib/types";
import { emptyResumeData } from "#/lib/types";
import { extractResumeData } from "#/server/extract-resume";
import UploadOverlay from "./components/upload-overlay";
import {
	CTASection,
	FaqSection,
	Footer,
	HeroSection,
	HowItWorksSection,
	McpSection,
	Navigation,
	PrivacySection,
	SkillsShowcaseSection,
} from "./sections";
import type { Phase } from "./types";
import { loadSettings, phaseLabels } from "./utils";

export default function LandingFeature() {
	const router = useRouter();
	const [phase, setPhase] = useState<Phase>("idle");
	const [error, setError] = useState<string | null>(null);
	const fileInputRef = useRef<HTMLInputElement>(null);
	const jsonFileInputRef = useRef<HTMLInputElement>(null);
	const [hasResumes, setHasResumes] = useState(false);
	const [showUploadOverlay, setShowUploadOverlay] = useState(false);
	const [showCreateDialog, setShowCreateDialog] = useState(false);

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
			toastManager.add({
				type: "success",
				title: "Resume imported",
				description: "Your resume has been extracted and saved.",
			});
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

	const handleStartFromScratch = useCallback(() => {
		clearPendingAiMode();
		setShowCreateDialog(true);
	}, []);

	const handleSelectMode = useCallback((modeId: string) => {
		setPendingAiMode(modeId);
		setShowCreateDialog(true);
	}, []);

	const handleCreateBlank = useCallback(async () => {
		setShowCreateDialog(false);
		const saved = await saveResume(emptyResumeData(), "Blank Resume");
		router.navigate({ to: "/editor", search: { resumeId: saved.id } });
	}, [router]);

	const handleCreateSample = useCallback(async () => {
		setShowCreateDialog(false);
		const saved = await saveResume(sampleData as ResumeData, "Sample Resume");
		router.navigate({ to: "/editor", search: { resumeId: saved.id } });
	}, [router]);

	const handleCreateImportPdf = useCallback(() => {
		setShowCreateDialog(false);
		const s = loadSettings();
		if (s.apiKey.trim()) {
			fileInputRef.current?.click();
		} else {
			setShowUploadOverlay(true);
		}
	}, []);

	const handleCreateImportJson = useCallback(() => {
		setShowCreateDialog(false);
		jsonFileInputRef.current?.click();
	}, []);

	const handleJsonFileSelected = useCallback(
		async (e: React.ChangeEvent<HTMLInputElement>) => {
			const file = e.target.files?.[0];
			if (!file) return;
			const parsed = parseResumeJson(await file.text());
			e.target.value = "";
			if (!parsed.ok) {
				setError(parsed.error);
				setShowCreateDialog(true);
				return;
			}
			const saved = await saveResume(
				parsed.data,
				parsed.data.basics.name || "Imported Resume",
			);
			toastManager.add({
				type: "success",
				title: "Resume imported",
				description: saved.name,
			});
			router.navigate({ to: "/editor", search: { resumeId: saved.id } });
		},
		[router],
	);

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
				<Navigation hasResumes={hasResumes} />
				<HeroSection
					onUploadClick={handleUploadClick}
					onCreateNew={handleStartFromScratch}
				/>
				<HowItWorksSection />
				<SkillsShowcaseSection onSelectMode={handleSelectMode} />
				<McpSection />
				<PrivacySection />
				<FaqSection />
				<CTASection
					onUploadClick={handleUploadClick}
					onCreateNew={handleStartFromScratch}
				/>
				<Footer />

				<input
					ref={fileInputRef}
					type="file"
					accept=".pdf,application/pdf"
					className="hidden"
					onChange={handleFileSelect}
				/>
				<input
					ref={jsonFileInputRef}
					type="file"
					accept=".json,application/json"
					className="hidden"
					onChange={handleJsonFileSelected}
				/>

				<CreateResumeDialog
					open={showCreateDialog}
					onOpenChange={(open) => {
						setShowCreateDialog(open);
						if (!open) clearPendingAiMode();
					}}
					uploadPhase={phase === "done" ? "saving" : phase}
					uploadError={error}
					onBlank={handleCreateBlank}
					onSample={handleCreateSample}
					onImportPdf={handleCreateImportPdf}
					onImportJson={handleCreateImportJson}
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
					<div className="fixed inset-0 z-60 flex items-center justify-center bg-background/80 backdrop-blur-sm">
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
