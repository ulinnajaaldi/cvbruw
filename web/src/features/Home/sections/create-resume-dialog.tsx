import { FileJson, FileText, Upload, Users } from "lucide-react";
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

export type UploadPhase = "idle" | "extracting" | "calling-llm" | "saving";

interface CreateResumeDialogProps {
	open: boolean;
	onOpenChange: (open: boolean) => void;
	uploadPhase: UploadPhase;
	uploadError: string | null;
	onBlank: () => void;
	onSample: () => void;
	onImportPdf: () => void;
	onImportJson: () => void;
}

export function CreateResumeDialog({
	open,
	onOpenChange,
	uploadPhase,
	uploadError,
	onBlank,
	onSample,
	onImportPdf,
	onImportJson,
}: CreateResumeDialogProps) {
	return (
		<Dialog open={open} onOpenChange={onOpenChange}>
			<DialogPopup>
				<DialogHeader>
					<DialogTitle>Create new resume</DialogTitle>
					<DialogDescription>Choose how you'd like to start.</DialogDescription>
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
								onClick={onBlank}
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
								onClick={onSample}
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
								onClick={onImportPdf}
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
							<button
								type="button"
								className="flex items-start gap-3 rounded-lg border border-border p-4 text-left transition-colors hover:bg-accent/50"
								onClick={onImportJson}
							>
								<div className="mt-0.5 flex size-8 shrink-0 items-center justify-center rounded-md bg-muted">
									<FileJson className="size-4 text-muted-foreground" />
								</div>
								<div>
									<p className="text-sm font-medium">Import JSON</p>
									<p className="text-xs text-muted-foreground">
										Restore a resume from a cvbruw JSON file.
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
					<DialogClose render={<Button variant="ghost" />}>Cancel</DialogClose>
				</DialogFooter>
			</DialogPopup>
		</Dialog>
	);
}
