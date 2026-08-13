import { ArrowDown, ArrowUp, Trash2 } from "lucide-react";
import { Button } from "#/components/ui/button";
import { Input } from "#/components/ui/input";
import { Switch } from "#/components/ui/switch";
import { moveItem, removeAt, updateAt } from "../lib/array-utils";
import type { ResumeSection } from "../lib/types";
import {
	emptyFreeformItem,
	emptyTimelineItem,
	isSectionEnabled,
} from "../lib/types";
import { FreeformItemEditor } from "./FreeformItemEditor";
import { TimelineItemEditor } from "./TimelineItemEditor";

export function SectionEditor({
	section,
	onChange,
	onRemove,
	onMoveUp,
	onMoveDown,
	onAIImproveItem,
}: {
	section: ResumeSection;
	onChange: (section: ResumeSection) => void;
	onRemove: () => void;
	onMoveUp: () => void;
	onMoveDown: () => void;
	onAIImproveItem?: (itemIndex: number) => void;
}) {
	function addItem() {
		if (section.type === "timeline") {
			onChange({ ...section, items: [...section.items, emptyTimelineItem()] });
		} else {
			onChange({ ...section, items: [...section.items, emptyFreeformItem()] });
		}
	}

	return (
		<div className="rounded-2xl border bg-card p-3 sm:p-4 flex flex-col gap-3">
			<div className="flex flex-col gap-2">
				<Input
					className="w-full font-semibold"
					value={section.title}
					onChange={(e) => onChange({ ...section, title: e.target.value })}
				/>
				<div className="flex items-center justify-between gap-2">
					<button
						type="button"
						className="flex items-center gap-2 text-xs text-muted-foreground transition-colors hover:text-foreground"
						onClick={() => onChange({ ...section, enabled: !isSectionEnabled(section) })}
					>
						<Switch
							checked={isSectionEnabled(section)}
							onCheckedChange={(checked) =>
								onChange({ ...section, enabled: checked })
							}
							aria-label={`${isSectionEnabled(section) ? "Hide" : "Show"} ${section.title} section`}
							className="pointer-events-none"
						/>
						{isSectionEnabled(section) ? "Visible" : "Hidden"}
					</button>
					<div className="flex items-center gap-1">
						<Button
							variant="ghost"
							size="icon-xs"
							onClick={onMoveUp}
							aria-label="Move section up"
						>
							<ArrowUp />
						</Button>
						<Button
							variant="ghost"
							size="icon-xs"
							onClick={onMoveDown}
							aria-label="Move section down"
						>
							<ArrowDown />
						</Button>
						<Button
							variant="ghost"
							size="icon-xs"
							onClick={onRemove}
							aria-label="Remove section"
							className="text-destructive hover:text-destructive"
						>
							<Trash2 />
						</Button>
					</div>
				</div>
			</div>

			<div className="flex flex-col gap-2">
				{section.type === "timeline"
					? section.items.map((item, i) => (
							<TimelineItemEditor
								key={i}
								item={item}
								onChange={(updated) =>
									onChange({
										...section,
										items: updateAt(section.items, i, updated),
									})
								}
								onRemove={() =>
									onChange({ ...section, items: removeAt(section.items, i) })
								}
								onMoveUp={() =>
									onChange({
										...section,
										items: moveItem(section.items, i, -1),
									})
								}
								onMoveDown={() =>
									onChange({
										...section,
										items: moveItem(section.items, i, 1),
									})
								}
								onAIImprove={
									onAIImproveItem ? () => onAIImproveItem(i) : undefined
								}
							/>
						))
					: section.items.map((item, i) => (
							<FreeformItemEditor
								key={i}
								item={item}
								onChange={(updated) =>
									onChange({
										...section,
										items: updateAt(section.items, i, updated),
									})
								}
								onRemove={() =>
									onChange({ ...section, items: removeAt(section.items, i) })
								}
							/>
						))}
			</div>

			<Button
				variant="ghost"
				size="sm"
				className="w-full border border-dashed border-border sm:w-auto"
				onClick={addItem}
			>
				+ Add entry
			</Button>
		</div>
	);
}
