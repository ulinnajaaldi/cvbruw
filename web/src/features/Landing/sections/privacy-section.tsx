import { Check } from "lucide-react";
import type React from "react";
import { PRIVACY_ITEMS, PRIVACY_NODES } from "../config";

const PrivacySection: React.FC = () => {
	return (
		<section id="privacy" className="border-t border-border px-4 py-20">
			<div className="mx-auto max-w-4xl">
				<div className="mb-12 text-center">
					<h2 className="font-heading text-3xl font-bold tracking-tight md:text-4xl">
						Your data never leaves your browser
					</h2>
					<p className="mt-3 text-muted-foreground">
						Zero-server architecture. Your resume stays on your machine.
					</p>
				</div>

				<div className="grid gap-8 md:grid-cols-2">
					<div className="flex items-center justify-center rounded-xl border border-dashed border-border bg-muted/50 p-4 sm:p-5">
						<div className="flex flex-col items-center gap-2 sm:flex-row sm:gap-1.5">
							{PRIVACY_NODES.map((node, i) => (
								<div
									key={node.label}
									className="flex flex-col items-center gap-2 sm:flex-row sm:gap-1.5"
								>
									<div className="flex flex-col items-center gap-1">
										<div className="flex min-h-9 min-w-9 items-center justify-center rounded-lg border border-border bg-card px-2 text-xs font-semibold sm:min-h-10 sm:min-w-10">
											{node.label}
										</div>
										<span className="max-w-16 text-center text-[10px] leading-tight text-muted-foreground sm:max-w-none">
											{node.sub}
										</span>
									</div>

									{i < PRIVACY_NODES.length - 1 && (
										<>
											{/* Panah bawah — mobile */}
											<svg
												width="10"
												height="18"
												viewBox="0 0 10 18"
												fill="none"
												aria-hidden="true"
												className="block shrink-0 text-muted-foreground sm:hidden"
											>
												<line
													x1="5"
													y1="0"
													x2="5"
													y2="11"
													stroke="currentColor"
													strokeWidth="1.5"
													strokeDasharray="3 2.5"
												/>
												<polygon
													points="1.5,11 5,17 8.5,11"
													fill="currentColor"
												/>
											</svg>

											{/* Panah kanan — desktop */}
											<svg
												width="20"
												height="10"
												viewBox="0 0 20 10"
												fill="none"
												aria-hidden="true"
												className="hidden shrink-0 text-muted-foreground sm:block"
											>
												<line
													x1="0"
													y1="5"
													x2="13"
													y2="5"
													stroke="currentColor"
													strokeWidth="1.5"
													strokeDasharray="3 2.5"
												/>
												<polygon
													points="13,1.5 19,5 13,8.5"
													fill="currentColor"
												/>
											</svg>
										</>
									)}
								</div>
							))}
						</div>
					</div>

					<div className="flex flex-col gap-3">
						{PRIVACY_ITEMS.map((item, i) => (
							<div
								key={item.label}
								className={`opacity-0 animate-fade-up animate-delay-${(i + 1) * 100} flex items-start gap-3 rounded-lg border border-border bg-card p-3 transition-colors hover:bg-accent/50`}
							>
								<div className="mt-0.5 flex size-5 shrink-0 items-center justify-center rounded-full bg-emerald-100 dark:bg-emerald-900/30">
									<Check className="size-3 text-emerald-600 dark:text-emerald-400" />
								</div>
								<div>
									<p className="text-sm font-medium">{item.label}</p>
									<p className="text-xs text-muted-foreground">
										{item.description}
									</p>
								</div>
							</div>
						))}
					</div>
				</div>
			</div>
		</section>
	);
};

export default PrivacySection;
