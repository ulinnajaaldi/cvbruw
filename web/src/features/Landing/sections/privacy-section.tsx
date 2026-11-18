import { ArrowRight, Check, ExternalLink } from "lucide-react";
import type React from "react";
import { Fragment } from "react";
import { PRIVACY_FLOWS, PRIVACY_ITEMS, REPO_URL } from "../config";

const itemClass =
	"animate-fade-up flex items-start gap-3 rounded-lg border border-border bg-card p-3 transition-colors hover:bg-accent/50";

const PrivacySection: React.FC = () => {
	return (
		<section id="privacy" className="border-t border-border px-4 py-20">
			<div className="mx-auto max-w-5xl">
				<div className="mb-12 text-center">
					<h2 className="font-heading text-3xl font-bold tracking-tight text-balance md:text-4xl">
						Your resume, on your terms
					</h2>
					<p className="mx-auto mt-3 max-w-2xl text-pretty text-muted-foreground">
						Resumes are saved in your browser, not in an account. Content leaves
						only when you export a PDF or ask AI for suggestions.
					</p>
				</div>

				<div className="grid items-stretch gap-6 md:grid-cols-[1.15fr_1fr]">
					<div className="flex flex-col gap-6 rounded-xl border border-dashed border-border bg-muted/50 p-5 sm:p-7">
						{PRIVACY_FLOWS.map((flow) => (
							<div key={flow.label} className="space-y-3">
								<div>
									<p className="font-mono text-[11px] font-semibold uppercase tracking-wider text-blue-600">
										{flow.label}
									</p>
									<p className="text-xs text-muted-foreground">{flow.hint}</p>
								</div>
								<div className="flex flex-col items-stretch gap-2 sm:flex-row sm:items-stretch">
									{flow.nodes.map((node, index) => (
										<Fragment key={node.label}>
											<div className="flex flex-1 flex-col justify-center rounded-lg border border-border bg-card px-3 py-2 text-center">
												<span className="text-sm font-semibold">
													{node.label}
												</span>
												<span className="text-[11px] leading-tight text-muted-foreground">
													{node.sub}
												</span>
											</div>
											{index < flow.nodes.length - 1 && (
												<ArrowRight
													className="mx-auto size-4 shrink-0 rotate-90 self-center text-muted-foreground sm:rotate-0"
													aria-hidden="true"
												/>
											)}
										</Fragment>
									))}
								</div>
							</div>
						))}

						<p className="border-t border-border/70 pt-4 text-sm leading-relaxed text-muted-foreground">
							Your API key is stored in this browser. During an AI request it is
							sent through the stateless CVBRUW server to your provider, and it
							is not written to a database or kept after the request. PDF export
							follows the same request-only path.{" "}
							<a
								href={REPO_URL}
								target="_blank"
								rel="noopener noreferrer"
								className="font-medium text-foreground underline underline-offset-4"
							>
								Audit the code on GitHub
							</a>
							.
						</p>
					</div>

					<div className="flex flex-col gap-3">
						{PRIVACY_ITEMS.map((item, i) => {
							const content = (
								<>
									<div className="mt-0.5 flex size-5 shrink-0 items-center justify-center rounded-full bg-emerald-100 dark:bg-emerald-900/30">
										<Check className="size-3 text-emerald-600 dark:text-emerald-400" />
									</div>
									<div className="min-w-0">
										<p className="flex items-center gap-1.5 text-sm font-medium">
											{item.label}
											{item.href && (
												<ExternalLink className="size-3 text-muted-foreground" />
											)}
										</p>
										<p className="text-xs text-muted-foreground">
											{item.description}
										</p>
									</div>
								</>
							);

							return item.href ? (
								<a
									key={item.label}
									href={item.href}
									target="_blank"
									rel="noopener noreferrer"
									className={`${itemClass} animate-delay-${(i + 1) * 100} opacity-0`}
								>
									{content}
								</a>
							) : (
								<div
									key={item.label}
									className={`${itemClass} animate-delay-${(i + 1) * 100} opacity-0`}
								>
									{content}
								</div>
							);
						})}
					</div>
				</div>
			</div>
		</section>
	);
};

export default PrivacySection;
