import { Eye, Pencil } from "lucide-react";
import { useState } from "react";
import { ResumeEditor } from "#/components/ResumeEditor";
import { ResumePreview } from "#/components/ResumePreview";
import { ScrollArea } from "#/components/ui/scroll-area";
import type { ChangeSet } from "#/lib/changes";
import type { ResumeData } from "#/lib/types";

interface EditorPaneProps {
	data: ResumeData;
	onChange: (data: ResumeData) => void;
	changes: ChangeSet;
	hasAiKey: boolean;
	onOpenAiSettings: () => void;
	onPreviewPageCountChange: (pages: number) => void;
}

export function EditorPane({
	data,
	onChange,
	changes,
	hasAiKey,
	onOpenAiSettings,
	onPreviewPageCountChange,
}: EditorPaneProps) {
	const [mobileView, setMobileView] = useState<"edit" | "preview">("edit");

	return (
		<main className="flex h-full min-h-0 flex-1 flex-col gap-2 p-2 sm:p-4">
			<div className="flex shrink-0 rounded-lg border border-border bg-muted/40 p-1 lg:hidden">
				<button
					type="button"
					onClick={() => setMobileView("edit")}
					aria-pressed={mobileView === "edit"}
					className={`flex flex-1 items-center justify-center gap-1.5 rounded-md px-3 py-1.5 text-xs font-medium transition-colors ${
						mobileView === "edit"
							? "bg-background text-foreground shadow-sm"
							: "text-muted-foreground hover:text-foreground"
					}`}
				>
					<Pencil className="size-3.5" />
					Edit
				</button>
				<button
					type="button"
					onClick={() => setMobileView("preview")}
					aria-pressed={mobileView === "preview"}
					className={`flex flex-1 items-center justify-center gap-1.5 rounded-md px-3 py-1.5 text-xs font-medium transition-colors ${
						mobileView === "preview"
							? "bg-background text-foreground shadow-sm"
							: "text-muted-foreground hover:text-foreground"
					}`}
				>
					<Eye className="size-3.5" />
					Preview
				</button>
			</div>

			<div className="grid min-h-0 flex-1 grid-cols-1 gap-4 lg:grid-cols-2">
				<div
					className={
						mobileView === "preview"
							? "hidden h-full min-h-0 lg:block"
							: "h-full min-h-0"
					}
				>
					<ResumeEditor
						data={data}
						onChange={onChange}
						hasAiKey={hasAiKey}
						onOpenAiSettings={onOpenAiSettings}
					/>
				</div>
				<ScrollArea
					className={
						mobileView === "edit" ? "hidden h-full lg:block" : "h-full"
					}
				>
					<ResumePreview
						data={data}
						changes={changes}
						onPageCountChange={onPreviewPageCountChange}
					/>
				</ScrollArea>
			</div>
		</main>
	);
}
