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

				<div className="grid grid-cols-1 items-center gap-6 md:grid-cols-[1fr_auto_1fr_auto_1fr]">
					{STEPS.map((step, i) => (
						<div key={step.label} className="contents">
							<div className="flex flex-col items-center gap-3 text-center">
								<div
									className={`opacity-0 animate-fade-up animate-delay-${(i + 1) * 100} flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-blue-600`}
								>
									<step.icon className="size-4" />
									{step.label}
								</div>
								<h3
									className={`opacity-0 animate-fade-up animate-delay-${(i + 1) * 100} text-lg font-semibold`}
								>
									{step.title}
								</h3>
								<p
									className={`opacity-0 animate-fade-up animate-delay-${(i + 1) * 100} max-w-60 text-sm leading-relaxed text-muted-foreground`}
								>
									{step.description}
								</p>
							</div>
							{i < STEPS.length - 1 && (
								<>
									<div className="my-4 border-b border-dashed border-border md:hidden" />
									<div className="hidden items-center self-center md:flex">
										<svg
											width="40"
											height="12"
											viewBox="0 0 40 12"
											fill="none"
											aria-hidden="true"
											className="text-muted-foreground"
										>
											<line
												x1="0"
												y1="6"
												x2="30"
												y2="6"
												stroke="currentColor"
												strokeWidth="1.5"
												strokeDasharray="4 3"
											/>
											<polygon points="30,2 38,6 30,10" fill="currentColor" />
										</svg>
									</div>
								</>
							)}
						</div>
					))}
				</div>
			</div>
		</section>
	);
};

export default HowItWorksSection;
