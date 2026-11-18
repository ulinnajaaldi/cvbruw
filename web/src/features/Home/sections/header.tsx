import { Link, useNavigate } from "@tanstack/react-router";
import {
	Check,
	Download,
	FileJson,
	FolderOpen,
	Layers,
	MoreHorizontal,
	Plus,
	Redo2,
	ShieldCheck,
	Trash2,
	Undo2,
	Upload,
} from "lucide-react";
import { Button } from "#/components/ui/button";
import { Menu, MenuItem, MenuPopup, MenuTrigger } from "#/components/ui/menu";
import type { ChangeSet } from "#/lib/changes";
import type { SavedResume } from "#/lib/db";
import type { SaveStatus } from "../types";

interface HeaderProps {
	saveStatus: SaveStatus;
	resumes: SavedResume[];
	changes: ChangeSet;
	onNewResume: () => void;
	onDeleteClick: () => void;
	onOpenLibrary: () => void;
	onMarkReviewed: () => void;
	onDownload: () => void;
	onExportJson: () => void;
	onImportJson: () => void;
	onCheckReadiness: () => void;
	onUndo: () => void;
	onRedo: () => void;
	canUndo: boolean;
	canRedo: boolean;
	atsErrorCount: number;
	downloading: boolean;
}

export function Header({
	saveStatus,
	resumes,
	changes,
	onNewResume,
	onDeleteClick,
	onOpenLibrary,
	onMarkReviewed,
	onDownload,
	onExportJson,
	onImportJson,
	onCheckReadiness,
	onUndo,
	onRedo,
	canUndo,
	canRedo,
	atsErrorCount,
	downloading,
}: HeaderProps) {
	const navigate = useNavigate();

	return (
		<header className="shrink-0 border-b border-border px-2 sm:px-4 py-2 flex items-center justify-between gap-1 sm:gap-3">
			<div className="flex items-center gap-1.5 sm:gap-3 min-w-0">
				<div className="min-w-0">
					<Link to="/" aria-label="Back to home">
						<h1 className="text-sm font-semibold truncate leading-tight">
							CVBRUW
						</h1>
					</Link>
					<div className="flex items-center gap-1.5">
						<span
							className={`size-1.5 rounded-full shrink-0 ${
								saveStatus === "saving"
									? "bg-amber-500"
									: saveStatus === "saved"
										? "bg-emerald-500"
										: "bg-muted-foreground/40"
							}`}
						/>
						<p className="text-[11px] text-muted-foreground ">
							{saveStatus === "saving" && "Saving…"}
							{saveStatus === "saved" && "Saved"}
							{saveStatus === "idle" && "Not saved yet"}
						</p>
					</div>
				</div>
			</div>

			<div className="flex items-center gap-0.5 sm:gap-1.5 shrink-0">
				<Menu>
					<MenuTrigger
						render={
							<Button variant="ghost" size="icon-sm" className="sm:hidden" />
						}
					>
						<Layers className="size-4" />
					</MenuTrigger>
					<MenuTrigger
						render={
							<Button
								variant="ghost"
								size="sm"
								className="hidden sm:inline-flex"
							/>
						}
					>
						Resume
					</MenuTrigger>
					<MenuPopup align="start">
						{resumes.length === 0 && (
							<MenuItem disabled>No saved resumes</MenuItem>
						)}
						{resumes.map((r) => (
							<MenuItem
								key={r.id}
								onClick={() => {
									navigate({
										to: "/editor",
										search: { resumeId: r.id },
									});
								}}
								className="min-w-32"
							>
								<div className="flex flex-col min-w-0">
									<span className="truncate text-sm">{r.name}</span>
									<span className="text-xs text-muted-foreground">
										{new Date(r.updatedAt).toLocaleDateString()}
									</span>
								</div>
							</MenuItem>
						))}
						<MenuItem onClick={onOpenLibrary}>
							<FolderOpen className="size-4 mr-2" />
							Manage resumes
						</MenuItem>
					</MenuPopup>
				</Menu>

				<Menu>
					<MenuTrigger render={<Button variant="ghost" size="icon-sm" />}>
						<MoreHorizontal className="size-4" />
					</MenuTrigger>
					<MenuPopup align="end">
						<MenuItem onClick={onCheckReadiness}>
							<ShieldCheck className="size-4 mr-2" />
							Check readiness{atsErrorCount > 0 ? ` (${atsErrorCount})` : ""}
						</MenuItem>
						<MenuItem onClick={onNewResume}>
							<Plus className="size-4 mr-2" />
							New resume
						</MenuItem>
						<MenuItem onClick={onExportJson}>
							<FileJson className="size-4 mr-2" />
							Export JSON
						</MenuItem>
						<MenuItem onClick={onImportJson}>
							<Upload className="size-4 mr-2" />
							Import JSON
						</MenuItem>
						{changes.hasChanges && (
							<MenuItem onClick={onMarkReviewed}>
								<Check className="size-4 mr-2" />
								Mark reviewed
							</MenuItem>
						)}
						<MenuItem onClick={onUndo} disabled={!canUndo}>
							<Undo2 className="size-4 mr-2" />
							Undo
						</MenuItem>
						<MenuItem onClick={onRedo} disabled={!canRedo}>
							<Redo2 className="size-4 mr-2" />
							Redo
						</MenuItem>
						<MenuItem onClick={onDeleteClick} className="text-destructive">
							<Trash2 className="size-4 mr-2" />
							Delete
						</MenuItem>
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
