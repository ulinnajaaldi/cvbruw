import {
	ArrowLeft,
	ArrowRight,
	Briefcase,
	KeyRound,
	Plus,
	Sparkles,
} from "lucide-react";
import { useCallback, useEffect, useState } from "react";
import { Button } from "#/components/ui/button";
import { Input } from "#/components/ui/input";
import { ScrollArea } from "#/components/ui/scroll-area";
import {
	Select,
	SelectItem,
	SelectPopup,
	SelectTrigger,
	SelectValue,
} from "#/components/ui/select";
import {
	consumePendingAiMode,
	setPreferredSkillId,
	TAILOR_JOB_MODE,
} from "#/lib/ai-mode";
import type { AISuggestion } from "#/lib/ai-suggestions";
import { type ApplyResult, applySuggestions } from "#/lib/apply-suggestions";
import { moveItem, removeAt, updateAt } from "../lib/array-utils";
import type { ResumeData, ResumeSection } from "../lib/types";
import { AIPanel } from "./AIPanel";
import { BasicsEditor } from "./BasicsEditor";
import { SectionEditor } from "./SectionEditor";

const sectionTypes = [
	{ label: "Timeline (org + dates + bullets)", value: "timeline" },
	{ label: "Freeform (label + text)", value: "freeform" },
];

function slugify(title: string): string {
	const base = title
		.toLowerCase()
		.replace(/[^a-z0-9]+/g, "-")
		.replace(/(^-|-$)/g, "");
	return base || `section-${Date.now()}`;
}

type StepEntry =
	| { kind: "basics" }
	| { kind: "section"; id: string; title: string }
	| { kind: "add" };

export type ActiveStep =
	| { kind: "basics" }
	| {
			kind: "section";
			id: string;
			title: string;
			sectionType: "timeline" | "freeform";
			itemCount: number;
	  }
	| { kind: "add" };

function sectionChipLabel(title: string): string {
	return (
		title
			.replace(/\s*&\s.*$/, "")
			.replace(/\s+(experience|section)$/i, "")
			.trim() || title
	);
}

export function ResumeEditor({
	data,
	onChange,
	hasAiKey,
	onOpenAiSettings,
}: {
	data: ResumeData;
	onChange: (data: ResumeData) => void;
	hasAiKey: boolean;
	onOpenAiSettings: () => void;
}) {
	const [newSectionType, setNewSectionType] = useState<"timeline" | "freeform">(
		"timeline",
	);
	const [newSectionTitle, setNewSectionTitle] = useState("");
	const [currentStep, setCurrentStep] = useState(0);
	const [showAIPanel, setShowAIPanel] = useState(false);
	const [tailorMode, setTailorMode] = useState(false);
	const [aiItemContext, setAiItemContext] = useState<string | null>(null);

	useEffect(() => {
		const pendingMode = consumePendingAiMode();
		if (!pendingMode) return;
		if (pendingMode === TAILOR_JOB_MODE) {
			setTailorMode(true);
		} else {
			setPreferredSkillId(pendingMode);
		}
		setShowAIPanel(true);
	}, []);

	function openAiPanel(mode: "improve" | "tailor") {
		if (!hasAiKey) {
			onOpenAiSettings();
			return;
		}
		setTailorMode(mode === "tailor");
		setShowAIPanel(true);
	}

	const steps: StepEntry[] = [
		{ kind: "basics" },
		...data.sections.map((s) => ({
			kind: "section" as const,
			id: s.id,
			title: s.title,
		})),
		{ kind: "add" },
	];

	const totalSteps = steps.length;
	const contentSteps = steps.filter((s) => s.kind !== "add").length;
	const onAddStep = steps[currentStep]?.kind === "add";
	const atEnd = currentStep >= totalSteps - 1;
	const atStart = currentStep <= 0;

	function clampStep(n: number) {
		return Math.max(0, Math.min(n, totalSteps - 1));
	}

	function goToStep(n: number) {
		setCurrentStep(clampStep(n));
	}

	function addSection() {
		const title = newSectionTitle.trim() || "New Section";
		const section: ResumeSection =
			newSectionType === "timeline"
				? {
						id: slugify(title),
						title,
						type: "timeline",
						enabled: true,
						items: [],
					}
				: {
						id: slugify(title),
						title,
						type: "freeform",
						enabled: true,
						items: [],
					};
		onChange({ ...data, sections: [...data.sections, section] });
		setNewSectionTitle("");
		setCurrentStep(data.sections.length + 1);
	}

	function removeSection(index: number) {
		onChange({ ...data, sections: removeAt(data.sections, index) });
		if (currentStep > index + 1) {
			setCurrentStep((s) => s - 1);
		} else if (currentStep === index + 1 && currentStep >= totalSteps - 1) {
			setCurrentStep(clampStep(totalSteps - 2));
		}
	}

	function handleAIImproveItem(itemIndex: number) {
		if (step?.kind !== "section") return;
		const sec = data.sections.find((s) => s.id === step.id);
		if (sec?.type !== "timeline") return;
		const item = sec.items[itemIndex];
		if (!item) return;

		const highlights = item.highlights.filter(Boolean).join("\n");
		const context = `Focus on this specific work experience entry at ${item.organization || "unknown organization"}:

Organization: ${item.organization || "(empty)"}
Location: ${item.location || "(empty)"}
Role: ${item.role || "(empty)"} (${item.dateStart || "?"} - ${item.dateEnd || "?"})
Highlights:
${highlights || "(no highlights yet)"}

Improve the bullet points using the XYZ formula: "Accomplished [X] as measured by [Y] by doing [Z]". Add quantified metrics where possible. Ensure each bullet starts with a strong action verb.`;

		setAiItemContext(context);
		setShowAIPanel(true);
	}

	const handleApplyAISuggestions = useCallback(
		(suggestions: AISuggestion[]): ApplyResult => {
			const result = applySuggestions(data, suggestions);
			onChange(result.data);
			return result;
		},
		[data, onChange],
	);

	const step = steps[currentStep];

	const activeStep: ActiveStep =
		step?.kind === "section"
			? (() => {
					const sec = data.sections.find((s) => s.id === step.id);
					return sec
						? {
								kind: "section",
								id: sec.id,
								title: sec.title,
								sectionType: sec.type,
								itemCount: sec.items.length,
							}
						: {
								kind: "section",
								id: step.id,
								title: step.title,
								sectionType: "timeline",
								itemCount: 0,
							};
				})()
			: step?.kind === "basics"
				? { kind: "basics" }
				: { kind: "add" };

	return (
		<div className="flex flex-col h-full overflow-hidden">
			{/* Stepper */}
			<div className="flex shrink-0 flex-wrap items-center gap-1 border-b px-1 py-2">
				{steps.map((s, i) => {
					const active = i === currentStep;
					const label =
						s.kind === "basics"
							? "Basics"
							: s.kind === "add"
								? "Add"
								: sectionChipLabel(s.title || "Section");
					return (
						<button
							key={s.kind === "section" ? s.id : s.kind}
							type="button"
							onClick={() => goToStep(i)}
							title={s.kind === "section" ? s.title : undefined}
							aria-current={active ? "step" : undefined}
							aria-label={
								s.kind === "add"
									? "Add a section"
									: `Step ${i + 1} of ${contentSteps}: ${s.kind === "section" ? s.title : label}`
							}
							className={[
								"inline-flex max-w-full shrink-0 items-center gap-1 rounded-full px-2.5 py-1 text-xs font-medium ring-1 transition-colors",
								active
									? "bg-blue-50 text-blue-700 ring-blue-200 dark:bg-blue-950/40 dark:text-blue-300 dark:ring-blue-900"
									: "bg-muted text-foreground/75 ring-transparent hover:bg-muted/80 hover:text-foreground",
							].join(" ")}
						>
							{s.kind === "add" ? (
								<Plus className="size-3" />
							) : (
								<span className="opacity-60">{i + 1}</span>
							)}
							<span className="max-w-32 truncate">{label}</span>
						</button>
					);
				})}
			</div>

			{/* AI actions */}
			<div className="flex shrink-0 flex-wrap items-center gap-1.5 px-1 py-2">
				<Button
					size="sm"
					className="border-blue-600 bg-blue-600 text-white hover:bg-blue-700"
					onClick={() => openAiPanel("improve")}
				>
					<Sparkles className="size-3.5" />
					AI Improve
				</Button>
				<Button
					size="sm"
					variant="outline"
					onClick={() => openAiPanel("tailor")}
				>
					<Briefcase className="size-3.5" />
					Tailor to job
				</Button>
				<Button
					variant={hasAiKey ? "ghost" : "outline"}
					size="sm"
					onClick={onOpenAiSettings}
					title={
						hasAiKey
							? "AI provider and key configured"
							: "Add an API key to enable AI features"
					}
					className={
						hasAiKey
							? "ml-auto text-muted-foreground"
							: "ml-auto border-amber-300 bg-amber-50 text-amber-900 hover:bg-amber-100 dark:border-amber-900 dark:bg-amber-950/30 dark:text-amber-200 dark:hover:bg-amber-950/50"
					}
				>
					{hasAiKey ? (
						<span className="size-1.5 rounded-full bg-emerald-500" />
					) : (
						<KeyRound className="size-3.5" />
					)}
					{hasAiKey ? "AI key ready" : "Add AI key"}
				</Button>
			</div>

			{/* Step content */}
			<ScrollArea className="flex-1 min-h-0 px-1 pb-4">
				{step?.kind === "basics" && (
					<BasicsEditor
						basics={data.basics}
						onChange={(basics) => onChange({ ...data, basics })}
					/>
				)}

				{step?.kind === "section" &&
					(() => {
						const idx = data.sections.findIndex((s) => s.id === step.id);
						const sec = data.sections[idx];
						if (!sec) return null;
						return (
							<SectionEditor
								section={sec}
								onChange={(updated) =>
									onChange({
										...data,
										sections: updateAt(data.sections, idx, updated),
									})
								}
								onRemove={() => removeSection(idx)}
								onMoveUp={() =>
									onChange({
										...data,
										sections: moveItem(data.sections, idx, -1),
									})
								}
								onMoveDown={() =>
									onChange({
										...data,
										sections: moveItem(data.sections, idx, 1),
									})
								}
								onAIImproveItem={
									sec.type === "timeline" ? handleAIImproveItem : undefined
								}
							/>
						);
					})()}

				{step?.kind === "add" && (
					<div className="rounded-2xl border border-dashed p-4 flex flex-col gap-3">
						<h3 className="text-sm font-semibold">Add a new section</h3>
						<Input
							placeholder="Section title, e.g. Certifications"
							value={newSectionTitle}
							onChange={(e) => setNewSectionTitle(e.target.value)}
						/>
						<Select
							items={sectionTypes}
							value={newSectionType}
							onValueChange={(v) =>
								setNewSectionType(v as "timeline" | "freeform")
							}
						>
							<SelectTrigger>
								<SelectValue />
							</SelectTrigger>
							<SelectPopup>
								{sectionTypes.map((item) => (
									<SelectItem key={item.value} value={item}>
										{item.label}
									</SelectItem>
								))}
							</SelectPopup>
						</Select>
						<Button onClick={addSection} className="w-full">
							<Plus className="size-4" />
							Add section
						</Button>
					</div>
				)}
			</ScrollArea>

			{/* Nav buttons — always pinned to bottom */}
			<div className="shrink-0 flex items-center justify-between gap-2 pt-2 border-t px-1">
				<Button
					variant="outline"
					size="sm"
					disabled={atStart}
					onClick={() => goToStep(currentStep - 1)}
				>
					<ArrowLeft className="size-3.5" />
					Previous
				</Button>
				<span className="text-xs text-muted-foreground tabular-nums">
					{onAddStep
						? "Add a section"
						: `Step ${currentStep + 1} of ${contentSteps}`}
				</span>
				<Button
					variant="outline"
					size="sm"
					disabled={atEnd}
					onClick={() => goToStep(currentStep + 1)}
				>
					Next
					<ArrowRight className="size-3.5" />
				</Button>
			</div>

			{/* AI Panel */}
			{showAIPanel && (
				<AIPanel
					resumeData={data}
					activeStep={activeStep}
					initialContext={aiItemContext}
					startInTailorMode={tailorMode}
					onApplySuggestions={handleApplyAISuggestions}
					onOpenSettings={onOpenAiSettings}
					onClose={() => {
						setShowAIPanel(false);
						setTailorMode(false);
						setAiItemContext(null);
					}}
				/>
			)}
		</div>
	);
}
