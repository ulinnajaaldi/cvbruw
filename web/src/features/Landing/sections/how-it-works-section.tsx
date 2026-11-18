import { STEPS } from "../config";

const HowItWorksSection: React.FC = () => {
	return (
		<section id="how-it-works" className="border-t border-border px-4 py-20">
			<div className="mx-auto max-w-5xl">
				<div className="mb-12 text-center">
					<h2 className="font-heading text-3xl font-bold tracking-tight md:text-4xl">
						How it works
					</h2>
					<p className="mt-3 text-muted-foreground">
						Three steps to an ATS-optimized resume.
					</p>
				</div>

				<div className="mx-auto grid max-w-4xl grid-cols-1 items-start gap-6 md:grid-cols-[1fr_auto_1fr_auto_1fr]">
					{STEPS.map((step, i) => (
						<div key={step.label} className="contents">
							<div className="flex h-full flex-col items-center gap-3 text-center">
								<div
									className={`animate-fade-up animate-delay-${(i + 1) * 100} flex items-center gap-2 font-mono text-xs font-semibold uppercase tracking-wider text-blue-600 opacity-0`}
								>
									<span className="flex size-5 items-center justify-center rounded-full border border-blue-600/30 text-[10px] tabular-nums">
										{i + 1}
									</span>
									<step.icon className="size-4" />
									{step.label}
								</div>
								<h3
									className={`animate-fade-up animate-delay-${(i + 1) * 100} text-lg font-semibold opacity-0`}
								>
									{step.title}
								</h3>
								<p
									className={`animate-fade-up animate-delay-${(i + 1) * 100} max-w-60 text-sm leading-relaxed text-muted-foreground opacity-0`}
								>
									{step.description}
								</p>
							</div>
							{i < STEPS.length - 1 && (
								<>
									<div className="my-4 border-b border-dashed border-border md:hidden" />
									<div className="hidden items-center self-start pt-2 md:flex">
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
