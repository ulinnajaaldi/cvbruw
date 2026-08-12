import { useNavigate, useSearch } from "@tanstack/react-router";
import { useEffect, useMemo, useRef, useState } from "react";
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
import sampleData from "#/lib/sample-resume-data.json";
import type { ResumeData } from "#/lib/types";
import { Route as EditorRoute } from "#/routes/editor";
import { generatePdf } from "#/server/generate-pdf";
import { EditorPane, Header } from "./sections";
import type { SaveStatus } from "./types";

const HomeFeature = () => {
	const { resumeId } = useSearch({ from: EditorRoute.fullPath });
	const navigate = useNavigate({ from: EditorRoute.fullPath });

	const [data, setData] = useState<ResumeData>(sampleData as ResumeData);
	const [baselineData, setBaselineData] = useState<ResumeData | null>(null);
	const [loaded, setLoaded] = useState(false);
	const [saveStatus, setSaveStatus] = useState<SaveStatus>("idle");
	const [downloading, setDownloading] = useState(false);
	const [downloadError, setDownloadError] = useState<string | null>(null);
	const [resumes, setResumes] = useState<SavedResume[]>([]);
	const [showDeleteDialog, setShowDeleteDialog] = useState(false);
	const saveTimer = useRef<ReturnType<typeof setTimeout> | null>(null);

	const changes: ChangeSet = useMemo(() => {
		if (!baselineData) return { paths: new Set(), hasChanges: false };
		return computeChanges(baselineData, data);
	}, [baselineData, data]);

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
				setData(loadedData);
				setBaselineData(structuredClone(loadedData));
			}
			if (!cancelled) setLoaded(true);
		}
		load();
		return () => {
			cancelled = true;
		};
	}, [resumeId]);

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

	async function handleDownload() {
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

	async function handleNewResume() {
		if (!confirm("Create a new blank resume? Current changes are auto-saved."))
			return;
		const saved = await saveResume(sampleData as ResumeData, "New Resume");
		toastManager.add({
			type: "success",
			title: "New resume created",
			description: "A blank resume has been added.",
		});
		navigate({ to: "/editor", search: { resumeId: saved.id } });
		setData(sampleData as ResumeData);
		setBaselineData(structuredClone(sampleData as ResumeData));
	}

	function handleMarkReviewed() {
		setBaselineData(structuredClone(data));
	}

	return (
		<div className="h-auto lg:h-dvh flex flex-col">
			<Header
				saveStatus={saveStatus}
				resumes={resumes}
				changes={changes}
				onNewResume={handleNewResume}
				onDeleteClick={() => setShowDeleteDialog(true)}
				onMarkReviewed={handleMarkReviewed}
				onDownload={handleDownload}
				downloading={downloading}
			/>

			{downloadError && (
				<div className="mx-4 mt-3 shrink-0">
					<Alert variant="error">
						<AlertTitle>{downloadError}</AlertTitle>
					</Alert>
				</div>
			)}

			<EditorPane data={data} onChange={setData} changes={changes} />

			<AlertDialog open={showDeleteDialog} onOpenChange={setShowDeleteDialog}>
				<AlertDialogPopup>
					<AlertDialogHeader>
						<AlertDialogTitle>Delete resume?</AlertDialogTitle>
						<AlertDialogDescription>
							This will permanently delete this resume. You cannot undo this action.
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
		</div>
	);
};

export default HomeFeature;
