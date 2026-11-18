import { EyeOff, ZoomIn, ZoomOut } from "lucide-react";
import type { ReactNode } from "react";
import { useEffect, useRef, useState } from "react";
import type { ChangeSet } from "../lib/changes";
import {
	hasBasicsChanged,
	hasItemChanged,
	hasSectionChanged,
} from "../lib/changes";
import type {
	FreeformItem,
	ResumeBasics,
	ResumeData,
	ResumeSection,
	TimelineItem,
} from "../lib/types";
import { isSectionEnabled } from "../lib/types";

/**
 * Mirrors ../../../src/template.js exactly (same Tailwind classes, same
 * structure). That file renders to an HTML string for Puppeteer; this
 * renders the same layout as JSX for the live, in-browser preview.
 *
 * IMPORTANT: if you change the visual design here, mirror the change in
 * src/template.js too (and vice versa) -- these two are intentionally kept
 * in lockstep so the preview never lies about what the PDF will look like.
 */

function ContactLine({ basics }: { basics: ResumeBasics }) {
	const parts: ReactNode[] = [];
	if (basics.phone) parts.push(basics.phone);
	if (basics.email) parts.push(basics.email);
	for (const link of basics.links ?? []) {
		parts.push(
			<a key={link.url} href={link.url} className="text-black no-underline">
				{link.label}
			</a>,
		);
	}

	return (
		<>
			{parts.map((part, i) => (
				<span key={i}>
					{i > 0 && <span className="mx-2">|</span>}
					{part}
				</span>
			))}
		</>
	);
}

function TimelineItemView({
	item,
	changed,
}: {
	item: TimelineItem;
	changed?: boolean;
}) {
	return (
		<div
			className={`mb-2 break-inside-avoid ${changed ? "pl-2 border-l-2 border-amber-400" : ""}`}
		>
			<div className="flex justify-between text-[10.5pt] font-bold">
				<span>
					{item.organization}
					{item.location ? ` - ${item.location}` : ""}
				</span>
				<span>
					{item.dateStart} - {item.dateEnd}
				</span>
			</div>
			<div className="text-[10.5pt] italic mb-[2pt]">{item.role}</div>
			<ul className="list-disc pl-[14pt] text-[10.5pt] leading-[1.22]">
				{item.highlights.map((h, i) => (
					<li key={i} className="mb-[2pt]">
						{h}
					</li>
				))}
			</ul>
		</div>
	);
}

function FreeformItemView({
	item,
	changed,
}: {
	item: FreeformItem;
	changed?: boolean;
}) {
	return (
		<div
			className={`mb-[4pt] text-[10.5pt] leading-[1.22] ${changed ? "pl-2 border-l-2 border-amber-400" : ""}`}
		>
			<span className="font-bold">{item.label}:</span> <span>{item.text}</span>
		</div>
	);
}

function SectionView({
	section,
	changes,
}: {
	section: ResumeSection;
	changes?: ChangeSet;
}) {
	const sectionChanged = changes
		? hasSectionChanged(changes, section.id)
		: false;

	return (
		<section
			className={`mt-[8pt] ${sectionChanged ? "bg-amber-50 -mx-2 px-2 py-1 rounded" : ""}`}
		>
			<h2 className="text-[11pt] font-bold border-b border-black pb-[2pt] mb-2">
				{section.title}
			</h2>
			{section.type === "freeform"
				? section.items.map((item, i) => (
						<FreeformItemView
							key={i}
							item={item}
							changed={changes ? hasItemChanged(changes, section.id, i) : false}
						/>
					))
				: section.items.map((item, i) => (
						<TimelineItemView
							key={i}
							item={item}
							changed={changes ? hasItemChanged(changes, section.id, i) : false}
						/>
					))}
		</section>
	);
}

const MM_TO_PX = 96 / 25.4;
const PAGE_WIDTH = 210 * MM_TO_PX;
const PAGE_HEIGHT = 297 * MM_TO_PX;

export function ResumePreview({
	data,
	changes,
	onPageCountChange,
}: {
	data: ResumeData;
	changes?: ChangeSet;
	onPageCountChange?: (pages: number) => void;
}) {
	const basicsChanged = changes ? hasBasicsChanged(changes) : false;
	const containerRef = useRef<HTMLDivElement>(null);
	const pageRef = useRef<HTMLDivElement>(null);
	const [fitScale, setFitScale] = useState(1);
	const [zoom, setZoom] = useState(1);
	const [contentHeight, setContentHeight] = useState(PAGE_HEIGHT);

	useEffect(() => {
		const container = containerRef.current;
		if (!container) return;

		function update() {
			if (!container) return;
			const available = container.clientWidth - 8;
			setFitScale(Math.min(1, Math.max(0.3, available / PAGE_WIDTH)));
		}

		update();
		const observer = new ResizeObserver(update);
		observer.observe(container);
		return () => observer.disconnect();
	}, []);

	useEffect(() => {
		const page = pageRef.current;
		if (!page) return;

		function update() {
			if (!page) return;
			setContentHeight(Math.max(page.scrollHeight, PAGE_HEIGHT));
		}

		update();
		const observer = new ResizeObserver(update);
		observer.observe(page);
		return () => observer.disconnect();
	}, []);

	const scale = fitScale * zoom;
	const pageCount = Math.max(1, Math.ceil(contentHeight / PAGE_HEIGHT));
	const pageBreaks = Array.from({ length: pageCount - 1 }, (_, i) => i + 1);
	const scaledHeight = contentHeight * scale;

	useEffect(() => {
		onPageCountChange?.(pageCount);
	}, [pageCount, onPageCountChange]);

	return (
		<div className="w-full pb-4 pt-2">
			<div className="mb-2 flex flex-wrap items-center justify-between gap-2 px-1 text-[11px] text-muted-foreground">
				<span>Preview</span>
				<div className="flex items-center gap-0.5">
					<span className="mr-1">
						A4 · {pageCount} {pageCount === 1 ? "page" : "pages"}
					</span>
					<button
						type="button"
						onClick={() => setZoom((value) => Math.max(0.5, value - 0.1))}
						aria-label="Zoom out"
						title="Zoom out"
						className="flex size-6 items-center justify-center rounded-md transition-colors hover:bg-accent hover:text-foreground"
					>
						<ZoomOut className="size-3.5" />
					</button>
					<button
						type="button"
						onClick={() => setZoom(1)}
						title="Fit to width"
						aria-label={`Zoom ${Math.round(scale * 100)}%, fit to width`}
						className="min-w-9 rounded-md px-1 py-0.5 text-center tabular-nums transition-colors hover:bg-accent hover:text-foreground"
					>
						{Math.round(scale * 100)}%
					</button>
					<button
						type="button"
						onClick={() => setZoom((value) => Math.min(2, value + 0.1))}
						aria-label="Zoom in"
						title="Zoom in"
						className="flex size-6 items-center justify-center rounded-md transition-colors hover:bg-accent hover:text-foreground"
					>
						<ZoomIn className="size-3.5" />
					</button>
				</div>
			</div>
			<div ref={containerRef} className="w-full">
				<div
					className="relative mx-auto"
					style={{ width: PAGE_WIDTH * scale, height: scaledHeight }}
				>
					<div
						className="absolute left-0 top-0"
						style={{
							width: PAGE_WIDTH,
							transform: `scale(${scale})`,
							transformOrigin: "top left",
						}}
					>
						<div className="relative">
							<div
								ref={pageRef}
								className="font-sans text-black w-full min-h-[297mm] px-[7mm] pt-[12mm] pb-[13mm] bg-white shadow-lg"
							>
								<header
									className={`text-center ${basicsChanged ? "bg-amber-50 -mx-[7mm] px-[7mm] py-1 rounded" : ""}`}
								>
									<h1 className="text-[19pt] font-bold uppercase tracking-[0.5pt]">
										{data.basics.name || "Your Name"}
									</h1>
									<div className="text-[10.5pt] mt-[4pt]">
										<ContactLine basics={data.basics} />
									</div>
									<div className="text-[10.5pt]">{data.basics.location}</div>
								</header>

								<hr className="border-black mt-2 mb-2" />

								<p className="text-[10.5pt] text-left leading-[1.22]">
									{data.basics.summary}
								</p>

								{data.sections.map((section) =>
									!isSectionEnabled(section) ? (
										<div
											key={section.id}
											className="mt-[8pt] rounded border-2 border-dashed border-gray-300 bg-gray-50/60 px-2 py-2"
										>
											<div className="flex items-center justify-center gap-1.5 text-gray-400 text-[9pt]">
												<EyeOff className="size-3" />
												<span>{section.title}</span>
												<span className="font-semibold">
													— hidden, not in resume
												</span>
											</div>
										</div>
									) : (
										<SectionView
											key={section.id}
											section={section}
											changes={changes}
										/>
									),
								)}
							</div>

							{pageBreaks.map((page) => (
								<div
									key={page}
									className="pointer-events-none absolute inset-x-0 flex items-center gap-2"
									style={{ top: page * PAGE_HEIGHT }}
									aria-hidden="true"
								>
									<span className="h-px flex-1 border-t border-dashed border-neutral-300" />
									<span className="rounded-full border border-neutral-200 bg-white px-2 py-0.5 text-[8pt] uppercase tracking-wide text-neutral-400">
										Page {page + 1}
									</span>
									<span className="h-px flex-1 border-t border-dashed border-neutral-300" />
								</div>
							))}
						</div>
					</div>
				</div>
			</div>
		</div>
	);
}
