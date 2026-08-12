import { ResumeEditor } from "#/components/ResumeEditor";
import { ResumePreview } from "#/components/ResumePreview";
import { ScrollArea } from "#/components/ui/scroll-area";
import type { ChangeSet } from "#/lib/changes";
import type { ResumeData } from "#/lib/types";

interface EditorPaneProps {
	data: ResumeData;
	onChange: (data: ResumeData) => void;
	changes: ChangeSet;
}

export function EditorPane({ data, onChange, changes }: EditorPaneProps) {
	return (
		<main className="flex-1 min-h-0 grid grid-cols-1 lg:grid-cols-2 gap-4 p-4 h-full">
			<div className="h-full min-h-0">
				<ResumeEditor data={data} onChange={onChange} />
			</div>
			<ScrollArea className="h-full">
				<ResumePreview data={data} changes={changes} />
			</ScrollArea>
		</main>
	);
}
