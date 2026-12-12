import { Link, useNavigate } from "@tanstack/react-router";
import {
	Check,
	ChevronDown,
	Download,
	FileJson,
	FolderOpen,
	KeyRound,
	Layers,
	MoreHorizontal,
	Plug,
	Plus,
	Redo2,
	ShieldCheck,
	Trash2,
	Undo2,
	Upload,
} from "lucide-react";
import { Button } from "#/components/ui/button";
import {
	Menu,
	MenuGroup,
	MenuGroupLabel,
	MenuItem,
	MenuPopup,
	MenuSeparator,
	MenuTrigger,
} from "#/components/ui/menu";
import type { ChangeSet } from "#/lib/changes";
import type { SavedResume } from "#/lib/db";
import type { SaveStatus } from "../types";

interface HeaderProps {
	saveStatus: SaveStatus;
	resumes: SavedResume[];
	currentResumeName: string;
	changes: ChangeSet;
	onNewResume: () => void;
	onDeleteClick: () => void;
	onOpenLibrary: () => void;
	onMarkReviewed: () => void;
	onDownload: () => void;
	onExportJson: () => void;
	onImportJson: () => void;
	onCheckReadiness: () => void;
	onOpenAiSettings: () => void;
	onUndo: () => void;
	onRedo: () => void;
	canUndo: boolean;
	canRedo: boolean;
	atsIssueCount: number;
	downloading: boolean;
}

export function Header({
	saveStatus,
	resumes,
	currentResumeName,
	changes,
	onNewResume,
	onDeleteClick,
	onOpenLibrary,
	onMarkReviewed,
	onDownload,
	onExportJson,
	onImportJson,
	onCheckReadiness,
	onOpenAiSettings,
	onUndo,
	onRedo,
	canUndo,
	canRedo,
	atsIssueCount,
	downloading,
}: HeaderProps) {
	const navigate = useNavigate();

	return (
		<header className="flex shrink-0 items-center justify-between gap-2 border-b border-border px-2 py-2 sm:px-4">
			<div className="flex min-w-0 items-center gap-1.5 sm:gap-3">
				<Link to="/" aria-label="Back to home">
					<h1 className="truncate text-sm font-semibold leading-tight">
						CVBRUW
					</h1>
				</Link>
				<div className="flex items-center gap-1.5">
					<span
						className={`size-1.5 shrink-0 rounded-full ${
							saveStatus === "saving"
								? "bg-amber-500"
								: saveStatus === "saved"
									? "bg-emerald-500"
									: "bg-muted-foreground/40"
						}`}
					/>
					<p className="text-[11px] text-muted-foreground">
						{saveStatus === "saving" && "Saving…"}
						{saveStatus === "saved" && "Saved locally"}
						{saveStatus === "idle" && "Not saved yet"}
					</p>
				</div>
			</div>

			<div className="flex shrink-0 items-center gap-1 sm:gap-1.5">
				<Menu>
					<MenuTrigger
						render={
							<Button
								variant="outline"
								size="icon-sm"
								className="sm:hidden"
								aria-label="Switch resume"
							/>
						}
					>
						<Layers className="size-4" />
					</MenuTrigger>
					<MenuTrigger
						render={
							<Button
								variant="outline"
								size="sm"
								className="hidden max-w-56 sm:inline-flex"
								aria-label="Switch resume"
							/>
						}
					>
						<Layers className="size-4" />
						<span className="truncate">{currentResumeName}</span>
						<ChevronDown className="size-3.5 opacity-60" />
					</MenuTrigger>
					<MenuPopup align="start" className="min-w-56">
						<MenuGroup>
							<MenuGroupLabel>Your resumes</MenuGroupLabel>
							{resumes.length === 0 && (
								<MenuItem disabled>No saved resumes</MenuItem>
							)}
							{resumes.map((resume) => (
								<MenuItem
									key={resume.id}
									onClick={() => {
										navigate({
											to: "/editor",
											search: { resumeId: resume.id },
										});
									}}
									className="min-w-32"
								>
									<div className="flex min-w-0 flex-col">
										<span className="truncate text-sm">{resume.name}</span>
										<span className="text-xs text-muted-foreground">
											Updated {new Date(resume.updatedAt).toLocaleDateString()}
										</span>
									</div>
								</MenuItem>
							))}
							<MenuSeparator />
							<MenuItem onClick={onNewResume}>
								<Plus className="mr-2 size-4" />
								New resume
							</MenuItem>
							<MenuItem onClick={onOpenLibrary}>
								<FolderOpen className="mr-2 size-4" />
								Manage resumes
							</MenuItem>
						</MenuGroup>
					</MenuPopup>
				</Menu>

				<Button
					variant="ghost"
					size="icon-sm"
					className="hidden md:inline-flex"
					onClick={onUndo}
					disabled={!canUndo}
					aria-label="Undo"
					title="Undo (⌘Z)"
				>
					<Undo2 className="size-4" />
				</Button>
				<Button
					variant="ghost"
					size="icon-sm"
					className="hidden md:inline-flex"
					onClick={onRedo}
					disabled={!canRedo}
					aria-label="Redo"
					title="Redo (⇧⌘Z)"
				>
					<Redo2 className="size-4" />
				</Button>

				<Button
					variant="outline"
					size="sm"
					onClick={onCheckReadiness}
					title="Run ATS checks"
					aria-label={
						atsIssueCount > 0
							? `ATS check, ${atsIssueCount} ${atsIssueCount === 1 ? "issue" : "issues"}`
							: "ATS check, ready"
					}
				>
					<ShieldCheck className="size-4" />
					<span className="hidden sm:inline">
						ATS check
						{atsIssueCount > 0
							? ` · ${atsIssueCount} ${atsIssueCount === 1 ? "issue" : "issues"}`
							: " · Ready"}
					</span>
					{atsIssueCount > 0 && (
						<span className="rounded-full bg-amber-100 px-1.5 text-[10px] font-semibold text-amber-700 sm:hidden">
							{atsIssueCount}
						</span>
					)}
				</Button>

				<Menu>
					<MenuTrigger
						render={
							<Button
								variant="outline"
								size="sm"
								aria-label="More actions"
								title="More actions"
							/>
						}
					>
						<MoreHorizontal className="size-4" />
						<span className="hidden sm:inline">More</span>
						<ChevronDown className="hidden size-3.5 opacity-60 sm:block" />
					</MenuTrigger>
					<MenuPopup align="end" className="min-w-56">
						<MenuGroup>
							<MenuGroupLabel>Settings</MenuGroupLabel>
							<MenuItem onClick={onOpenAiSettings}>
								<KeyRound className="mr-2 size-4" />
								AI provider settings
							</MenuItem>
							<MenuItem
								onClick={() =>
									window.open("/#mcp", "_blank", "noopener,noreferrer")
								}
								title="Open the MCP setup on the landing page in a new tab."
							>
								<Plug className="mr-2 size-4" />
								Connect an AI agent (MCP)
							</MenuItem>
						</MenuGroup>
						<MenuSeparator />
						<MenuGroup>
							<MenuGroupLabel>Resume</MenuGroupLabel>
							<MenuItem onClick={onNewResume}>
								<Plus className="mr-2 size-4" />
								New resume
							</MenuItem>
							<MenuItem onClick={onExportJson}>
								<FileJson className="mr-2 size-4" />
								Export JSON
							</MenuItem>
							<MenuItem onClick={onImportJson}>
								<Upload className="mr-2 size-4" />
								Import JSON
							</MenuItem>
							{changes.hasChanges && (
								<MenuItem
									onClick={onMarkReviewed}
									title="Clears the changed-content highlight in the preview. It does not edit the resume."
								>
									<Check className="mr-2 size-4" />
									Mark changes reviewed
								</MenuItem>
							)}
							<MenuSeparator className="md:hidden" />
							<MenuItem
								onClick={onUndo}
								disabled={!canUndo}
								className="md:hidden"
							>
								<Undo2 className="mr-2 size-4" />
								Undo
							</MenuItem>
							<MenuItem
								onClick={onRedo}
								disabled={!canRedo}
								className="md:hidden"
							>
								<Redo2 className="mr-2 size-4" />
								Redo
							</MenuItem>
							<MenuSeparator />
							<MenuItem onClick={onDeleteClick} variant="destructive">
								<Trash2 className="mr-2 size-4" />
								Delete resume…
							</MenuItem>
						</MenuGroup>
					</MenuPopup>
				</Menu>

				<Button
					onClick={onDownload}
					disabled={downloading}
					size="sm"
					className="px-2.5 sm:px-4"
				>
					{downloading ? (
						<>
							<span className="size-3.5 animate-spin rounded-full border-2 border-current border-t-transparent sm:mr-1.5" />
							<span className="hidden sm:inline">Generating…</span>
						</>
					) : (
						<>
							<Download className="size-3.5 sm:mr-1.5" />
							<span className="hidden sm:inline">Download PDF</span>
						</>
					)}
				</Button>
			</div>
		</header>
	);
}
