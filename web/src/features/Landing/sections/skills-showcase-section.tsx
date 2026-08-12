import type React from "react";
import { SKILLS } from "../config";

const SkillsShowcaseSection: React.FC = () => {
	return (
		<section className="border-t border-border bg-muted/30 px-4 py-20">
			<div className="mx-auto max-w-4xl">
				<div className="mb-12 text-center">
					<h2 className="font-heading text-3xl font-bold tracking-tight md:text-4xl">
						Built-in optimization modes
					</h2>
					<p className="mt-3 text-muted-foreground">
						Choose the skill that matches your workflow.
					</p>
				</div>

				<div className="grid gap-4 sm:grid-cols-2 md:grid-cols-3">
					{SKILLS.map((skill, i) => (
						<div
							key={skill.name}
							className={`opacity-0 animate-fade-up animate-delay-${(i + 1) * 100} rounded-xl border border-border bg-card p-6 transition-all duration-200 hover:-translate-y-0.5 hover:border-neutral-300 hover:shadow-md`}
						>
							<div className="mb-4 flex size-10 items-center justify-center rounded-lg bg-muted">
								<skill.icon className="size-5 text-muted-foreground" />
							</div>
							<h3 className="mb-2 text-base font-semibold">{skill.name}</h3>
							<p className="mb-4 text-sm leading-relaxed text-muted-foreground">
								{skill.description}
							</p>
							<div className="flex flex-wrap gap-1.5">
								{skill.tags.map((tag) => (
									<span
										key={tag}
										className="inline-block rounded-md bg-muted px-2 py-0.5 text-xs text-muted-foreground"
									>
										{tag}
									</span>
								))}
							</div>
						</div>
					))}
				</div>
			</div>
		</section>
	);
};

export default SkillsShowcaseSection;
