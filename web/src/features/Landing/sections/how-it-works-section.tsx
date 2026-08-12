import type React from "react";
import { STEPS } from "../config";

const HowItWorksSection: React.FC = () => {
	return (
		<section id="how-it-works" className="border-t border-border px-4 py-20">
			<div className="mx-auto max-w-4xl">
				<div className="mb-12 text-center">
					<h2 className="font-heading text-3xl font-bold tracking-tight md:text-4xl">
						How it works
					</h2>
					<p className="mt-3 text-muted-foreground">
						Three steps to an ATS-optimized resume.
					</p>
				</div>

				<div className="flex flex-col items-start md:flex-row md:items-start">
					{STEPS.map((step, i) => (
						<div key={step.label} className="contents">
							<div className="w-full md:w-auto md:flex-1">
								<div
									className={`opacity-0 animate-fade-up animate-delay-${(i + 1) * 100} mb-2 flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-blue-600`}
								>
									<step.icon className="size-4" />
									{step.label}
								</div>
								<h3
									className={`opacity-0 animate-fade-up animate-delay-${(i + 1) * 100} mb-2 text-lg font-semibold`}
								>
									{step.title}
								</h3>
								<p
									className={`opacity-0 animate-fade-up animate-delay-${(i + 1) * 100} text-sm text-muted-foreground`}
								>
									{step.description}
								</p>
								{i < STEPS.length - 1 && (
									<div className="my-4 border-b border-dashed border-border md:hidden" />
								)}
							</div>
							{i < STEPS.length - 1 && (
								<div className="hidden items-center justify-center py-4 md:flex">
									<svg
										width="48"
										height="24"
										viewBox="0 0 48 24"
										fill="none"
										aria-hidden="true"
										className="text-muted-foreground"
									>
										<line
											x1="0"
											y1="12"
											x2="36"
											y2="12"
											stroke="currentColor"
											strokeWidth="1.5"
											strokeDasharray="4 3"
										/>
										<circle cx="42" cy="12" r="4" fill="currentColor" />
									</svg>
								</div>
							)}
						</div>
					))}
				</div>
			</div>
		</section>
	);
};

export default HowItWorksSection;
