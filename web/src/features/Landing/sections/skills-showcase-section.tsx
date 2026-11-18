import { ArrowRight } from "lucide-react";
import type React from "react";
import { SKILLS } from "../config";

const SkillsShowcaseSection: React.FC<{
	onSelectMode: (modeId: string) => void;
}> = ({ onSelectMode }) => {
	return (
		<section className="border-t border-border bg-muted/30 px-4 py-20">
			<div className="mx-auto max-w-5xl">
				<div className="mb-12 text-center">
					<h2 className="font-heading text-3xl font-bold tracking-tight md:text-4xl">
						Built-in optimization modes
					</h2>
					<p className="mt-3 text-muted-foreground">
						Pick a starting mode. You can switch it anytime in AI Improve.
					</p>
				</div>

				<div className="grid gap-4 sm:grid-cols-2 md:grid-cols-3">
					{SKILLS.map((mode, i) => (
						<button
							key={mode.name}
							type="button"
							onClick={() => onSelectMode(mode.modeId)}
							className={`animate-fade-up animate-delay-${(i + 1) * 100} group flex h-full flex-col rounded-xl border border-border bg-card p-6 text-left opacity-0 transition-all duration-200 hover:-translate-y-0.5 hover:border-neutral-300 hover:shadow-md focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:ring-offset-background`}
						>
							<div className="mb-4 flex size-10 items-center justify-center rounded-lg bg-muted">
								<mode.icon className="size-5 text-muted-foreground" />
							</div>
							<h3 className="mb-2 text-base font-semibold">{mode.name}</h3>
							<p className="mb-4 text-sm leading-relaxed text-muted-foreground">
								{mode.description}
							</p>
							<div className="mb-4 flex flex-wrap gap-1.5">
								{mode.tags.map((tag) => (
									<span
										key={tag}
										className="inline-block rounded-md bg-muted px-2 py-0.5 text-xs text-muted-foreground"
									>
										{tag}
									</span>
								))}
							</div>
							<span className="mt-auto inline-flex items-center gap-1 text-xs font-medium text-foreground">
								Use this mode
								<ArrowRight className="size-3.5 transition-transform group-hover:translate-x-0.5" />
							</span>
						</button>
					))}
				</div>
			</div>
		</section>
	);
};

export default SkillsShowcaseSection;
