import { Download, ShieldCheck, Sparkles } from "lucide-react";

export function EditorPreview() {
	return (
		<div
			aria-hidden="true"
			className="pointer-events-none relative mx-auto mt-14 w-full max-w-4xl select-none text-left"
		>
			<div className="absolute -inset-x-8 -top-6 -z-10 h-56 rounded-[3rem] bg-gradient-to-b from-blue-100/70 via-blue-50/40 to-transparent blur-2xl dark:from-blue-950/40 dark:via-blue-950/10" />
			<div className="overflow-hidden rounded-xl border border-border bg-card shadow-2xl shadow-neutral-900/10 ring-1 ring-black/5 dark:ring-white/10">
				<div className="flex items-center justify-between gap-3 border-b border-border bg-muted/40 px-3 py-2 sm:px-4">
					<div className="flex items-center gap-1.5">
						<span className="size-2.5 rounded-full bg-neutral-300 dark:bg-neutral-700" />
						<span className="size-2.5 rounded-full bg-neutral-300 dark:bg-neutral-700" />
						<span className="size-2.5 rounded-full bg-neutral-300 dark:bg-neutral-700" />
					</div>
					<span className="truncate text-[12px] text-muted-foreground">
						CVBRUW editor · live preview
					</span>
					<span className="hidden items-center gap-1 rounded-md bg-primary px-2 py-1 text-[11px] font-medium text-primary-foreground sm:inline-flex">
						<Download className="size-3" />
						Download PDF
					</span>
				</div>

				<div className="grid grid-cols-1 sm:grid-cols-[1fr_1.1fr]">
					<div className="space-y-3 border-b border-border p-4 sm:border-b-0 sm:border-r">
						<div className="flex flex-wrap gap-1">
							<span className="rounded-full bg-primary px-2 py-0.5 text-[11px] font-medium text-primary-foreground">
								1 Basics
							</span>
							<span className="rounded-full bg-muted px-2 py-0.5 text-[11px] text-muted-foreground">
								2 Work
							</span>
							<span className="rounded-full bg-muted px-2 py-0.5 text-[11px] text-muted-foreground">
								3 Education
							</span>
						</div>
						<div className="flex gap-1">
							<span className="inline-flex items-center gap-1 rounded-md bg-primary px-2 py-0.5 text-[11px] font-medium text-primary-foreground">
								<Sparkles className="size-2.5" />
								AI Improve
							</span>
							<span className="rounded-md border border-border px-2 py-0.5 text-[11px] text-muted-foreground">
								Tailor to job
							</span>
						</div>
						<div className="space-y-1">
							<span className="text-[11px] font-medium text-muted-foreground">
								Full name
							</span>
							<div className="rounded-md border border-border bg-background px-2 py-1.5 text-[12px]">
								John Doe
							</div>
						</div>
						<div className="space-y-1">
							<span className="text-[11px] font-medium text-muted-foreground">
								Summary
							</span>
							<div className="rounded-md border border-border bg-background px-2 py-1.5 text-[12px] leading-relaxed text-muted-foreground">
								Senior engineer with 5+ years shipping fast, accessible products
								used by millions.
							</div>
						</div>
						<div className="space-y-1">
							<span className="text-[11px] font-medium text-muted-foreground">
								Links
							</span>
							<div className="flex flex-wrap gap-1">
								<span className="rounded-md border border-border px-2 py-1 text-[11px]">
									linkedin.com/in/johndoe
								</span>
								<span className="rounded-md border border-border px-2 py-1 text-[11px]">
									johndoe.dev
								</span>
							</div>
						</div>
						<div className="rounded-lg border border-amber-200 bg-amber-50/80 p-2.5 dark:border-amber-900/60 dark:bg-amber-950/30">
							<div className="flex items-center justify-between gap-2">
								<span className="inline-flex items-center gap-1 text-[11px] font-semibold text-amber-900 dark:text-amber-200">
									<ShieldCheck className="size-3" />
									ATS check
								</span>
								<span className="rounded-full bg-amber-200 px-1.5 text-[9px] font-semibold text-amber-900 dark:bg-amber-900 dark:text-amber-100">
									2 issues
								</span>
							</div>
							<div className="mt-2 space-y-1 text-[9px] text-amber-900/80 dark:text-amber-200/80">
								<div className="flex items-center justify-between">
									<span>Dates complete</span>
									<span className="text-emerald-600 dark:text-emerald-400">
										Pass
									</span>
								</div>
								<div className="flex items-center justify-between">
									<span>Page length</span>
									<span className="font-medium text-amber-700 dark:text-amber-300">
										2 pages · Issue
									</span>
								</div>
							</div>
						</div>
					</div>

					<div className="flex justify-center bg-neutral-100 p-4 sm:p-6 dark:bg-neutral-900">
						<div className="aspect-[210/297] w-full max-w-[280px] overflow-hidden bg-white p-5 shadow-md">
							<div className="text-center">
								<p className="text-[13px] font-bold uppercase tracking-wide text-black">
									John Doe
								</p>
								<p className="mt-1 text-[7px] text-neutral-600">
									+1-555-019-8372 | john.doe@example.com |
									linkedin.com/in/johndoe
								</p>
								<p className="text-[7px] text-neutral-600">
									San Francisco, California
								</p>
							</div>
							<div className="my-2 h-px bg-black" />
							<div className="space-y-1">
								<div className="h-[3px] w-full rounded bg-neutral-300" />
								<div className="h-[3px] w-full rounded bg-neutral-300" />
								<div className="h-[3px] w-3/4 rounded bg-neutral-300" />
							</div>
							<div className="mt-3">
								<p className="border-b border-black pb-0.5 text-[9px] font-bold text-black">
									Work Experience
								</p>
								<div className="mt-1.5 space-y-1">
									<div className="flex items-center justify-between">
										<span className="text-[8px] font-bold text-black">
											FinTech Global - San Francisco
										</span>
										<span className="text-[7px] text-neutral-600">
											2023 - Present
										</span>
									</div>
									<p className="text-[7px] italic text-neutral-600">
										Senior Software Engineer
									</p>
									<div className="space-y-0.5 pl-2">
										<div className="h-[2.5px] w-[94%] rounded bg-neutral-300" />
										<div className="h-[2.5px] w-[88%] rounded bg-neutral-300" />
										<div className="h-[2.5px] w-[91%] rounded bg-neutral-300" />
									</div>
								</div>
								<div className="mt-2 space-y-1">
									<div className="flex items-center justify-between">
										<span className="text-[8px] font-bold text-black">
											E-Shop Inc - Remote
										</span>
										<span className="text-[7px] text-neutral-600">
											2020 - 2023
										</span>
									</div>
									<p className="text-[7px] italic text-neutral-600">
										Software Engineer
									</p>
									<div className="space-y-0.5 pl-2">
										<div className="h-[2.5px] w-[90%] rounded bg-neutral-300" />
										<div className="h-[2.5px] w-[85%] rounded bg-neutral-300" />
									</div>
								</div>
							</div>
							<div className="mt-3">
								<p className="border-b border-black pb-0.5 text-[9px] font-bold text-black">
									Education
								</p>
								<div className="mt-1 flex items-center justify-between">
									<span className="text-[8px] font-bold text-black">
										University of Technology
									</span>
									<span className="text-[7px] text-neutral-600">
										2014 - 2018
									</span>
								</div>
								<p className="text-[7px] italic text-neutral-600">
									B.Sc. Computer Science
								</p>
							</div>
							<div className="mt-3 rounded border border-dashed border-neutral-300 p-1 text-center text-[7px] text-neutral-400">
								A4 · 1 page
							</div>
						</div>
					</div>
				</div>
			</div>
		</div>
	);
}
