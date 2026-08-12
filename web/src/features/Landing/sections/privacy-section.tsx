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
					<div className="flex flex-col items-center justify-center rounded-xl border border-dashed border-border bg-muted/50 p-8">
						<div className="flex items-center gap-3">
							{PRIVACY_NODES.map((node, i) => (
								<div key={node.label} className="flex items-center gap-3">
									<div className="flex flex-col items-center gap-1">
										<div className="flex size-12 items-center justify-center rounded-lg border border-border bg-card text-sm font-semibold">
											{node.label}
										</div>
										<span className="text-xs text-muted-foreground">
											{node.sub}
										</span>
									</div>
									{i < PRIVACY_NODES.length - 1 && (
										<svg
											width="32"
											height="16"
											viewBox="0 0 32 16"
											fill="none"
											aria-hidden="true"
											className="text-muted-foreground shrink-0"
										>
											<line
												x1="0"
												y1="8"
												x2="22"
												y2="8"
												stroke="currentColor"
												strokeWidth="1.5"
												strokeDasharray="4 3"
											/>
											<polygon points="22,4 30,8 22,12" fill="currentColor" />
										</svg>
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
