import { Copy, Pencil, Trash2 } from "lucide-react";
import { useState } from "react";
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
import { Input } from "#/components/ui/input";
import type { SavedResume } from "#/lib/db";

interface ResumeLibraryDialogProps {
	open: boolean;
	onOpenChange: (open: boolean) => void;
	resumes: SavedResume[];
	currentId?: string;
	onSelect: (id: string) => void;
	onRename: (id: string, name: string) => void;
	onDuplicate: (id: string) => void;
	onDelete: (id: string) => void;
	onCreate: () => void;
}

export function ResumeLibraryDialog({
	open,
	onOpenChange,
	resumes,
	currentId,
	onSelect,
	onRename,
	onDuplicate,
	onDelete,
	onCreate,
}: ResumeLibraryDialogProps) {
	const [editingId, setEditingId] = useState<string | null>(null);
	const [editName, setEditName] = useState("");
	const [pendingDelete, setPendingDelete] = useState<string | null>(null);

	const handleRenameStart = (resume: SavedResume) => {
		setEditingId(resume.id);
		setEditName(resume.name);
	};

	const handleRenameSave = (id: string) => {
		const trimmed = editName.trim();
		if (!trimmed) {
			setEditingId(null);
			setEditName("");
			return;
		}
		onRename(id, trimmed);
		setEditingId(null);
		setEditName("");
	};

	const handleRenameCancel = () => {
		setEditingId(null);
		setEditName("");
	};

	const handleDeleteConfirm = (id: string) => {
		setPendingDelete(id);
	};

	const handleDeleteExecute = () => {
		if (pendingDelete) {
			onDelete(pendingDelete);
			setPendingDelete(null);
		}
	};

	return (
		<>
			<Dialog open={open} onOpenChange={onOpenChange}>
				<DialogPopup className="max-w-lg">
					<DialogHeader>
						<DialogTitle>Your resumes</DialogTitle>
						<DialogDescription>
							Rename, duplicate, or delete a resume.
						</DialogDescription>
					</DialogHeader>

					<div className="px-6 py-2">
						{resumes.length === 0 ? (
							<div className="flex flex-col items-center gap-4 py-8 text-center">
								<p className="text-sm text-muted-foreground">No resumes yet.</p>
								<Button
									onClick={() => {
										onCreate();
										onOpenChange(false);
									}}
								>
									Create resume
								</Button>
							</div>
						) : (
							<div className="space-y-2 max-h-80 overflow-y-auto">
								{resumes.map((resume) => {
									const isCurrent = currentId && resume.id === currentId;
									const isEditing = editingId === resume.id;

									return (
										<button
											key={resume.id}
											type="button"
											className="flex items-center gap-2 rounded-lg border border-border p-3 transition-colors hover:bg-accent/50 text-left w-full"
											onClick={() => !isEditing && onSelect(resume.id)}
										>
											{isEditing ? (
												<div className="flex items-center gap-2 flex-1 min-w-0">
													<Input
														value={editName}
														onChange={(e) => setEditName(e.target.value)}
														onKeyDown={(e) => {
															if (e.key === "Enter")
																handleRenameSave(resume.id);
															if (e.key === "Escape") handleRenameCancel();
														}}
														autoFocus
														className="flex-1 min-w-0"
													/>
													<Button
														variant="ghost"
														size="icon-sm"
														onClick={() => handleRenameSave(resume.id)}
														aria-label="Save"
													>
														<svg
															className="size-4"
															viewBox="0 0 24 24"
															fill="none"
															stroke="currentColor"
															strokeWidth="2"
															role="img"
															aria-label="Save"
														>
															<polyline points="20 6 9 17 4 12" />
														</svg>
													</Button>
													<Button
														variant="ghost"
														size="icon-sm"
														onClick={handleRenameCancel}
														aria-label="Cancel"
													>
														<svg
															className="size-4"
															viewBox="0 0 24 24"
															fill="none"
															stroke="currentColor"
															strokeWidth="2"
															role="img"
															aria-label="Cancel"
														>
															<line x1="18" y1="6" x2="6" y2="18" />
															<line x1="6" y1="6" x2="18" y2="18" />
														</svg>
													</Button>
												</div>
											) : (
												<>
													<div className="flex-1 min-w-0 flex items-center gap-2">
														<span className="truncate text-sm font-medium">
															{resume.name}
														</span>
														{isCurrent && (
															<span className="text-[10px] font-medium text-primary px-1.5 py-0.5 rounded bg-primary/10">
																Current
															</span>
														)}
													</div>
													<span className="text-xs text-muted-foreground shrink-0 hidden sm:inline">
														{new Date(resume.updatedAt).toLocaleDateString()}
													</span>
													<Button
														variant="ghost"
														size="icon-sm"
														onClick={(e) => {
															e.stopPropagation();
															handleRenameStart(resume);
														}}
														aria-label="Rename"
													>
														<Pencil className="size-4" />
													</Button>
													<Button
														variant="ghost"
														size="icon-sm"
														onClick={(e) => {
															e.stopPropagation();
															onDuplicate(resume.id);
														}}
														aria-label="Duplicate"
													>
														<Copy className="size-4" />
													</Button>
													<Button
														variant="ghost"
														size="icon-sm"
														onClick={(e) => {
															e.stopPropagation();
															handleDeleteConfirm(resume.id);
														}}
														aria-label="Delete"
														className="text-destructive hover:text-destructive"
													>
														<Trash2 className="size-4" />
													</Button>
												</>
											)}
										</button>
									);
								})}
							</div>
						)}
					</div>

					<DialogFooter>
						<DialogClose
							render={<Button variant="ghost" />}
							onClick={() => {
								onCreate();
								onOpenChange(false);
							}}
						>
							Create new
						</DialogClose>
					</DialogFooter>
				</DialogPopup>
			</Dialog>

			<AlertDialog
				open={!!pendingDelete}
				onOpenChange={(open) => {
					if (!open) setPendingDelete(null);
				}}
			>
				<AlertDialogPopup>
					<AlertDialogHeader>
						<AlertDialogTitle>Delete resume?</AlertDialogTitle>
						<AlertDialogDescription>
							This cannot be undone.
						</AlertDialogDescription>
					</AlertDialogHeader>
					<AlertDialogFooter>
						<AlertDialogClose
							render={<Button variant="ghost" />}
							onClick={() => setPendingDelete(null)}
						>
							Cancel
						</AlertDialogClose>
						<AlertDialogClose
							render={<Button variant="destructive" />}
							onClick={handleDeleteExecute}
						>
							Delete
						</AlertDialogClose>
					</AlertDialogFooter>
				</AlertDialogPopup>
			</AlertDialog>
		</>
	);
}
