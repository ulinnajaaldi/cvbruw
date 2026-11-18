import { useNavigate, useSearch } from "@tanstack/react-router";
import { FileText, Upload, Users } from "lucide-react";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { Alert, AlertTitle } from "#/components/ui/alert";
import {
	AlertDialog,
	AlertDialogClose,
	AlertDialogDescription,
	AlertDialogFooter,
	AlertDialogHeader,
	AlertDialogPopup,
	AlertDialogTitle,
} from "#/components/ui/alert-dialog";
import { Button } from "#/components/ui/button";
import {
	Dialog,
	DialogClose,
	DialogDescription,
	DialogFooter,
	DialogHeader,
	DialogPopup,
	DialogTitle,
} from "#/components/ui/dialog";
import { toastManager } from "#/components/ui/toast";
import { loadSettings } from "#/features/Landing/utils";
import { useUndoableState } from "#/hooks/use-undoable-state";
import { runAtsChecks } from "#/lib/ats-check";
import type { ChangeSet } from "#/lib/changes";
import { computeChanges } from "#/lib/changes";
import type { SavedResume } from "#/lib/db";
import {
	clearResumeData,
	deleteResume,
	listResumes,
	loadResume,
	saveResume,
} from "#/lib/db";
import { extractTextFromPdf } from "#/lib/extract-pdf-text";
import {
	parseResumeJson,
	resumeFileName,
	serializeResume,
} from "#/lib/resume-io";
import sampleData from "#/lib/sample-resume-data.json";
import type { ResumeData } from "#/lib/types";
import { emptyResumeData } from "#/lib/types";
import { Route as EditorRoute } from "#/routes/editor";
import { extractResumeData } from "#/server/extract-resume";
import { generatePdf } from "#/server/generate-pdf";
import { EditorPane, Header } from "./sections";
import { ReadinessDialog } from "./sections/readiness-dialog";
import type { SaveStatus } from "./types";

const HomeFeature = () => {
	const { resumeId } = useSearch({ from: EditorRoute.fullPath });
	const navigate = useNavigate({ from: EditorRoute.fullPath });

	const {
		state: data,
		set: setData,
		undo,
		redo,
		reset,
		canUndo,
		canRedo,
	} = useUndoableState<ResumeData>(sampleData as ResumeData);
	const [baselineData, setBaselineData] = useState<ResumeData | null>(null);
	const [loaded, setLoaded] = useState(false);
	const [saveStatus, setSaveStatus] = useState<SaveStatus>("idle");
	const [downloading, setDownloading] = useState(false);
	const [downloadError, setDownloadError] = useState<string | null>(null);
	const [showReadiness, setShowReadiness] = useState(false);
	const [jsonImportError, setJsonImportError] = useState<string | null>(null);
	const [resumes, setResumes] = useState<SavedResume[]>([]);
	const [showDeleteDialog, setShowDeleteDialog] = useState(false);
	const [showNewDialog, setShowNewDialog] = useState(false);
	const [uploadPhase, setUploadPhase] = useState<
		"idle" | "extracting" | "calling-llm" | "saving"
	>("idle");
	const [uploadError, setUploadError] = useState<string | null>(null);
	const newFileInputRef = useRef<HTMLInputElement>(null);
	const jsonFileInputRef = useRef<HTMLInputElement>(null);
	const saveTimer = useRef<ReturnType<typeof setTimeout> | null>(null);

	const changes: ChangeSet = useMemo(() => {
		if (!baselineData) return { paths: new Set(), hasChanges: false };
		return computeChanges(baselineData, data);
	}, [baselineData, data]);

	const atsIssues = useMemo(() => runAtsChecks(data), [data]);
	const errorCount = useMemo(
		() => atsIssues.filter((i) => i.severity === "error").length,
		[atsIssues],
	);

	useEffect(() => {
		listResumes().then(setResumes);
	}, []);

	useEffect(() => {
		let cancelled = false;
		async function load() {
			let loadedData: ResumeData | null = null;
			if (resumeId) {
				const resume = await loadResume(resumeId);
				if (!cancelled && resume) loadedData = resume.data;
			} else {
				const resume = await loadResume("current");
				if (!cancelled && resume) loadedData = resume.data;
			}
			if (!cancelled && loadedData) {
				reset(loadedData);
				setBaselineData(structuredClone(loadedData));
			}
			if (!cancelled) setLoaded(true);
		}
		load();
		return () => {
			cancelled = true;
		};
	}, [resumeId, reset]);

	useEffect(() => {
		function onKeyDown(e: KeyboardEvent) {
			const mod = e.metaKey || e.ctrlKey;
			if (!mod || e.altKey) return;
			const target = e.target as HTMLElement | null;
			const editable =
				target &&
				(target.tagName === "INPUT" ||
					target.tagName === "TEXTAREA" ||
					target.tagName === "SELECT" ||
					target.isContentEditable);
			if (editable) return;

			const key = e.key.toLowerCase();
			if (key === "z" && !e.shiftKey) {
				e.preventDefault();
				undo();
			} else if ((key === "z" && e.shiftKey) || key === "y") {
				e.preventDefault();
				redo();
			}
		}
		window.addEventListener("keydown", onKeyDown);
		return () => window.removeEventListener("keydown", onKeyDown);
	}, [undo, redo]);

	useEffect(() => {
		if (!loaded) return;
		setSaveStatus("saving");
		if (saveTimer.current) clearTimeout(saveTimer.current);
		saveTimer.current = setTimeout(async () => {
			const saved = await saveResume(
				data,
				data.basics.name,
				resumeId || "current",
			);
			if (!resumeId) {
				navigate({ search: { resumeId: saved.id }, replace: true });
			}
			setSaveStatus("saved");
			listResumes().then(setResumes);
		}, 500);
		return () => {
			if (saveTimer.current) clearTimeout(saveTimer.current);
		};
	}, [data, loaded, resumeId, navigate]);

	async function downloadResume() {
		setDownloading(true);
		setDownloadError(null);
		try {
			const { pdf } = await generatePdf({ data });
			const bytes = Uint8Array.from(atob(pdf), (c) => c.charCodeAt(0));
			const blob = new Blob([bytes], { type: "application/pdf" });
			const url = URL.createObjectURL(blob);
			const a = document.createElement("a");
			const slug = (data.basics.name || "resume")
				.toLowerCase()
				.replace(/[^a-z0-9]+/g, "-");
			a.href = url;
			a.download = `${slug}-resume.pdf`;
			document.body.appendChild(a);
			a.click();
			a.remove();
			URL.revokeObjectURL(url);
			toastManager.add({
				type: "success",
				title: "PDF downloaded",
				description: `${slug}-resume.pdf`,
			});
		} catch (err) {
			const message = err instanceof Error ? err.message : String(err);
			setDownloadError(message);
			toastManager.add({
				type: "error",
				title: "Download failed",
				description: message,
			});
		} finally {
			setDownloading(false);
		}
	}

	function handleDownload() {
		if (errorCount > 0) {
			setShowReadiness(true);
			return;
		}
		downloadResume();
	}

	function handleExportJson() {
		const fileName = resumeFileName(data);
		const blob = new Blob([serializeResume(data)], {
			type: "application/json",
		});
		const url = URL.createObjectURL(blob);
		const a = document.createElement("a");
		a.href = url;
		a.download = fileName;
		document.body.appendChild(a);
		a.click();
		a.remove();
		URL.revokeObjectURL(url);
		toastManager.add({
			type: "success",
			title: "JSON exported",
			description: fileName,
		});
	}

	async function handleConfirmDelete() {
		setShowDeleteDialog(false);
		if (resumeId) {
			await deleteResume(resumeId);
		} else {
			await clearResumeData();
		}
		const remaining = await listResumes();
		setResumes(remaining);
		toastManager.add({
			type: "success",
			title: "Resume deleted",
			description: "The resume has been permanently removed.",
		});
		if (remaining.length > 0) {
			navigate({
				to: "/editor",
				search: { resumeId: remaining[0].id },
			});
		} else {
			navigate({ to: "/" });
		}
	}

	async function handleNewBlank() {
		setShowNewDialog(false);
		const blank = emptyResumeData();
		reset(blank);
		const saved = await saveResume(blank, "Blank Resume");
		toastManager.add({
			type: "success",
			title: "Blank resume created",
			description: "Start filling in your details.",
		});
		navigate({ to: "/editor", search: { resumeId: saved.id } });
		setBaselineData(structuredClone(blank));
	}

	async function handleNewSample() {
		setShowNewDialog(false);
		const sample = sampleData as ResumeData;
		reset(sample);
		const saved = await saveResume(sample, "Sample Resume");
		toastManager.add({
			type: "success",
			title: "Sample resume created",
			description: "Pre-filled with example data. Edit to make it yours.",
		});
		navigate({ to: "/editor", search: { resumeId: saved.id } });
		setBaselineData(structuredClone(sample));
	}

	function handleNewUploadClick() {
		setShowNewDialog(false);
		newFileInputRef.current?.click();
	}

	const handleNewFileSelected = useCallback(
		async (e: React.ChangeEvent<HTMLInputElement>) => {
			const file = e.target.files?.[0];
			if (!file) return;

			if (file.type !== "application/pdf") {
				setUploadError("Please upload a PDF file.");
				return;
			}

			const s = loadSettings();
			if (!s.apiKey.trim()) {
				navigate({ to: "/" });
				toastManager.add({
					type: "warning",
					title: "API key required",
					description: "Configure your AI provider on the upload page first.",
				});
				return;
			}

			setUploadPhase("extracting");
			setUploadError(null);

			let text: string;
			try {
				text = await extractTextFromPdf(file);
			} catch {
				setUploadError("Failed to read PDF. Try a different file.");
				setUploadPhase("idle");
				return;
			}

			if (!text) {
				setUploadError(
					"This PDF appears to be a scanned image. Please upload a text-based PDF.",
				);
				setUploadPhase("idle");
				return;
			}

			setUploadPhase("calling-llm");
			const result = await extractResumeData({
				data: {
					text,
					apiKey: s.apiKey.trim(),
					baseUrl: s.baseUrl.trim(),
					model: s.model.trim(),
				},
			});

			if (!result.success) {
				setUploadError(result.error);
				setUploadPhase("idle");
				return;
			}

			setUploadPhase("saving");
			const saved = await saveResume(
				result.data,
				result.data.basics.name || "Imported Resume",
			);
			toastManager.add({
				type: "success",
				title: "Resume imported",
				description: "Your resume has been extracted and saved.",
			});
			navigate({ to: "/editor", search: { resumeId: saved.id } });
			reset(result.data);
			setBaselineData(structuredClone(result.data));
			setUploadPhase("idle");
		},
		[navigate, reset],
	);

	const handleImportJsonSelected = useCallback(
		async (e: React.ChangeEvent<HTMLInputElement>) => {
			const file = e.target.files?.[0];
			e.target.value = "";
			if (!file) return;

			let text: string;
			try {
				text = await file.text();
			} catch {
				setJsonImportError("Could not read this file.");
				toastManager.add({
					type: "error",
					title: "Import failed",
					description: "Could not read this file.",
				});
				return;
			}

			const result = parseResumeJson(text);
			if (!result.ok) {
				setJsonImportError(result.error);
				toastManager.add({
					type: "error",
					title: "Import failed",
					description: result.error,
				});
				return;
			}

			const saved = await saveResume(
				result.data,
				result.data.basics.name || "Imported Resume",
			);
			navigate({ to: "/editor", search: { resumeId: saved.id } });
			reset(result.data);
			setBaselineData(structuredClone(result.data));
			setJsonImportError(null);
			toastManager.add({
				type: "success",
				title: "Resume imported",
				description: "A new resume was created from this JSON file.",
			});
		},
		[navigate, reset],
	);

	function handleMarkReviewed() {
		setBaselineData(structuredClone(data));
	}

	return (
		<div className="h-auto lg:h-dvh flex flex-col">
			<Header
				saveStatus={saveStatus}
				resumes={resumes}
				changes={changes}
				onNewResume={() => setShowNewDialog(true)}
				onDeleteClick={() => setShowDeleteDialog(true)}
				onMarkReviewed={handleMarkReviewed}
				onDownload={handleDownload}
				onCheckReadiness={() => setShowReadiness(true)}
				onUndo={undo}
				onRedo={redo}
				canUndo={canUndo}
				canRedo={canRedo}
				atsErrorCount={errorCount}
				downloading={downloading}
				onExportJson={handleExportJson}
				onImportJson={() => jsonFileInputRef.current?.click()}
			/>

			{downloadError && (
				<div className="mx-4 mt-3 shrink-0">
					<Alert variant="error">
						<AlertTitle>{downloadError}</AlertTitle>
					</Alert>
				</div>
			)}
			{jsonImportError && (
				<div className="mx-4 mt-3 shrink-0">
					<Alert variant="error">
						<AlertTitle>{jsonImportError}</AlertTitle>
					</Alert>
				</div>
			)}

			<EditorPane data={data} onChange={setData} changes={changes} />

			<AlertDialog open={showDeleteDialog} onOpenChange={setShowDeleteDialog}>
				<AlertDialogPopup>
					<AlertDialogHeader>
						<AlertDialogTitle>Delete resume?</AlertDialogTitle>
						<AlertDialogDescription>
							This will permanently delete this resume. You cannot undo this
							action.
						</AlertDialogDescription>
					</AlertDialogHeader>
					<AlertDialogFooter>
						<AlertDialogClose render={<Button variant="ghost" />}>
							Cancel
						</AlertDialogClose>
						<AlertDialogClose
							render={<Button variant="destructive" />}
							onClick={handleConfirmDelete}
						>
							Delete
						</AlertDialogClose>
					</AlertDialogFooter>
				</AlertDialogPopup>
			</AlertDialog>

			<Dialog open={showNewDialog} onOpenChange={setShowNewDialog}>
				<DialogPopup>
					<DialogHeader>
						<DialogTitle>Create new resume</DialogTitle>
						<DialogDescription>
							Choose how you'd like to start.
						</DialogDescription>
					</DialogHeader>

					<div className="px-6 pb-2">
						{uploadPhase !== "idle" ? (
							<div className="flex flex-col items-center gap-3 py-8">
								<div className="size-8 animate-spin rounded-full border-2 border-muted border-t-foreground" />
								<p className="text-sm text-muted-foreground">
									{uploadPhase === "extracting" && "Extracting text from PDF…"}
									{uploadPhase === "calling-llm" && "Analyzing with AI…"}
									{uploadPhase === "saving" && "Saving resume…"}
								</p>
							</div>
						) : (
							<div className="grid gap-2">
								<button
									type="button"
									className="flex items-start gap-3 rounded-lg border border-border p-4 text-left transition-colors hover:bg-accent/50"
									onClick={handleNewBlank}
								>
									<div className="mt-0.5 flex size-8 shrink-0 items-center justify-center rounded-md bg-muted">
										<FileText className="size-4 text-muted-foreground" />
									</div>
									<div>
										<p className="text-sm font-medium">Blank resume</p>
										<p className="text-xs text-muted-foreground">
											Start from scratch with empty fields.
										</p>
									</div>
								</button>
								<button
									type="button"
									className="flex items-start gap-3 rounded-lg border border-border p-4 text-left transition-colors hover:bg-accent/50"
									onClick={handleNewSample}
								>
									<div className="mt-0.5 flex size-8 shrink-0 items-center justify-center rounded-md bg-muted">
										<Users className="size-4 text-muted-foreground" />
									</div>
									<div>
										<p className="text-sm font-medium">Sample resume</p>
										<p className="text-xs text-muted-foreground">
											Pre-filled with example data. Edit to make it yours.
										</p>
									</div>
								</button>
								<button
									type="button"
									className="flex items-start gap-3 rounded-lg border border-border p-4 text-left transition-colors hover:bg-accent/50"
									onClick={handleNewUploadClick}
								>
									<div className="mt-0.5 flex size-8 shrink-0 items-center justify-center rounded-md bg-muted">
										<Upload className="size-4 text-muted-foreground" />
									</div>
									<div>
										<p className="text-sm font-medium">Import from PDF</p>
										<p className="text-xs text-muted-foreground">
											Upload an existing resume. AI extracts the content.
										</p>
									</div>
								</button>
							</div>
						)}

						{uploadError && (
							<p className="mt-2 text-xs text-destructive">{uploadError}</p>
						)}
					</div>

					<DialogFooter>
						<DialogClose render={<Button variant="ghost" />}>
							Cancel
						</DialogClose>
					</DialogFooter>
				</DialogPopup>
			</Dialog>

			<ReadinessDialog
				open={showReadiness}
				onOpenChange={setShowReadiness}
				issues={atsIssues}
				onDownload={downloadResume}
			/>

			<input
				ref={newFileInputRef}
				type="file"
				accept=".pdf,application/pdf"
				className="hidden"
				onChange={handleNewFileSelected}
			/>
			<input
				ref={jsonFileInputRef}
				type="file"
				accept=".json,application/json"
				className="hidden"
				onChange={handleImportJsonSelected}
			/>
		</div>
	);
};

export default HomeFeature;
