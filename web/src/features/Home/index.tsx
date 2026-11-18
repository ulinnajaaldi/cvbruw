import { useNavigate, useSearch } from "@tanstack/react-router";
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
import { toastManager } from "#/components/ui/toast";
import { loadSettings } from "#/features/Landing/utils";
import { useUndoableState } from "#/hooks/use-undoable-state";
import { runAtsChecks } from "#/lib/ats-check";
import type { ChangeSet } from "#/lib/changes";
import { computeChanges } from "#/lib/changes";
import type { SavedResume } from "#/lib/db";
import {
	deleteResume,
	duplicateResume,
	listResumes,
	loadResume,
	renameResume,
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
import { AiSettingsDialog } from "./sections/ai-settings-dialog";
import { CreateResumeDialog } from "./sections/create-resume-dialog";
import { ReadinessDialog } from "./sections/readiness-dialog";
import { ResumeLibraryDialog } from "./sections/resume-library-dialog";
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
	const [showLibrary, setShowLibrary] = useState(false);
	const [showAiSettings, setShowAiSettings] = useState(false);
	const [hasAiKey, setHasAiKey] = useState(false);
	const [previewPageCount, setPreviewPageCount] = useState(1);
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

	const atsIssues = useMemo(() => {
		const issues = runAtsChecks(data);
		if (previewPageCount >= 2) {
			issues.push({
				id: "ats-warning-page-length",
				severity: "warning",
				message: `The preview is ${previewPageCount} pages. Recruiters usually expect one page under 8 years of experience; keep two pages only if every line earns its place.`,
			});
		}
		return issues;
	}, [data, previewPageCount]);
	const errorCount = useMemo(
		() => atsIssues.filter((i) => i.severity === "error").length,
		[atsIssues],
	);
	const currentResumeName =
		resumes.find((resume) => resume.id === (resumeId || "current"))?.name ||
		data.basics.name ||
		"Untitled resume";

	useEffect(() => {
		listResumes().then(setResumes);
	}, []);

	useEffect(() => {
		setHasAiKey(Boolean(loadSettings().apiKey.trim()));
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
		await handleDeleteResume(resumeId || "current");
	}

	const handleSelectResume = (id: string) => {
		setShowLibrary(false);
		navigate({ to: "/editor", search: { resumeId: id } });
	};

	const handleRenameResume = async (id: string, name: string) => {
		const updated = await renameResume(id, name);
		if (!updated) return;
		setResumes(await listResumes());
		toastManager.add({
			type: "success",
			title: "Resume renamed",
			description: updated.name,
		});
	};

	const handleDuplicateResume = async (id: string) => {
		const copy = await duplicateResume(id);
		if (!copy) return;
		setResumes(await listResumes());
		setShowLibrary(false);
		toastManager.add({
			type: "success",
			title: "Resume duplicated",
			description: copy.name,
		});
		navigate({ to: "/editor", search: { resumeId: copy.id } });
	};

	const handleDeleteResume = async (id: string) => {
		await deleteResume(id);
		const remaining = await listResumes();
		setResumes(remaining);
		toastManager.add({ type: "success", title: "Resume deleted" });
		if (id === (resumeId || "current")) {
			if (remaining.length > 0) {
				navigate({ to: "/editor", search: { resumeId: remaining[0].id } });
			} else {
				navigate({ to: "/" });
			}
		}
	};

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

	function handleNewJsonClick() {
		setShowNewDialog(false);
		jsonFileInputRef.current?.click();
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
				currentResumeName={currentResumeName}
				changes={changes}
				onNewResume={() => setShowNewDialog(true)}
				onDeleteClick={() => setShowDeleteDialog(true)}
				onOpenLibrary={() => setShowLibrary(true)}
				onMarkReviewed={handleMarkReviewed}
				onDownload={handleDownload}
				onCheckReadiness={() => setShowReadiness(true)}
				onOpenAiSettings={() => setShowAiSettings(true)}
				onUndo={undo}
				onRedo={redo}
				canUndo={canUndo}
				canRedo={canRedo}
				atsIssueCount={atsIssues.length}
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

			<EditorPane
				data={data}
				onChange={setData}
				changes={changes}
				hasAiKey={hasAiKey}
				onOpenAiSettings={() => setShowAiSettings(true)}
				onPreviewPageCountChange={setPreviewPageCount}
			/>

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

			<CreateResumeDialog
				open={showNewDialog}
				onOpenChange={setShowNewDialog}
				uploadPhase={uploadPhase}
				uploadError={uploadError}
				onBlank={handleNewBlank}
				onSample={handleNewSample}
				onImportPdf={handleNewUploadClick}
				onImportJson={handleNewJsonClick}
			/>

			<ResumeLibraryDialog
				open={showLibrary}
				onOpenChange={setShowLibrary}
				resumes={resumes}
				currentId={resumeId || "current"}
				onSelect={handleSelectResume}
				onRename={handleRenameResume}
				onDuplicate={handleDuplicateResume}
				onDelete={handleDeleteResume}
				onCreate={() => {
					setShowLibrary(false);
					setShowNewDialog(true);
				}}
			/>

			<ReadinessDialog
				open={showReadiness}
				onOpenChange={setShowReadiness}
				issues={atsIssues}
				onDownload={downloadResume}
			/>

			<AiSettingsDialog
				open={showAiSettings}
				onOpenChange={setShowAiSettings}
				onSaved={() => setHasAiKey(true)}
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
