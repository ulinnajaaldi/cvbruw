import { Link } from "@tanstack/react-router";
import { Menu, X } from "lucide-react";
import { useState } from "react";
import { Button } from "#/components/ui/button";

const Navigation = ({
	hasResumes,
	onUploadClick,
	onCreateNew,
}: {
	hasResumes: boolean;
	onUploadClick: () => void;
	onCreateNew: () => void;
}) => {
	const [mobileOpen, setMobileOpen] = useState(false);

	return (
		<nav className="sticky top-0 z-50 border-b border-border bg-background/80 backdrop-blur-sm">
			<div className="mx-auto flex h-14 max-w-5xl items-center justify-between px-4">
				<Link to="/" className="text-lg font-bold tracking-tight">
					CVBRUW
				</Link>

				<div className="hidden items-center gap-6 md:flex">
					<a
						href="#how-it-works"
						className="text-sm text-muted-foreground transition-colors hover:text-foreground"
					>
						How it works
					</a>
					<a
						href="#privacy"
						className="text-sm text-muted-foreground transition-colors hover:text-foreground"
					>
						Privacy
					</a>
					{hasResumes && (
						<>
							<Link
								to="/editor"
								className="text-sm text-muted-foreground transition-colors hover:text-foreground"
							>
								Open resume
							</Link>
							<Button variant="ghost" size="sm" onClick={onCreateNew}>
								New resume
							</Button>
						</>
					)}
					<Button size="sm" onClick={onUploadClick}>
						Upload Resume
					</Button>
				</div>

				<button
					type="button"
					className="flex size-9 items-center justify-center rounded-lg text-muted-foreground transition-colors hover:bg-accent hover:text-foreground md:hidden"
					onClick={() => setMobileOpen(!mobileOpen)}
				>
					{mobileOpen ? <X className="size-5" /> : <Menu className="size-5" />}
				</button>
			</div>

			{mobileOpen && (
				<div className="border-t border-border bg-background px-4 pb-4 pt-2 md:hidden">
					<div className="flex flex-col gap-2">
						<button
							type="button"
							className="rounded-lg px-3 py-2 text-left text-sm text-muted-foreground transition-colors hover:bg-accent hover:text-foreground"
							onClick={() => {
								setMobileOpen(false);
								document
									.getElementById("how-it-works")
									?.scrollIntoView({ behavior: "smooth" });
							}}
						>
							How it works
						</button>
						<button
							type="button"
							className="rounded-lg px-3 py-2 text-left text-sm text-muted-foreground transition-colors hover:bg-accent hover:text-foreground"
							onClick={() => {
								setMobileOpen(false);
								document
									.getElementById("privacy")
									?.scrollIntoView({ behavior: "smooth" });
							}}
						>
							Privacy
						</button>
						{hasResumes && (
							<>
								<Link
									to="/editor"
									className="rounded-lg px-3 py-2 text-sm text-muted-foreground transition-colors hover:bg-accent hover:text-foreground"
									onClick={() => setMobileOpen(false)}
								>
									Open resume
								</Link>
								<Button
									variant="ghost"
									className="w-full"
									onClick={() => {
										setMobileOpen(false);
										onCreateNew();
									}}
								>
									New resume
								</Button>
							</>
						)}
						<Button
							className="w-full"
							onClick={() => {
								setMobileOpen(false);
								onUploadClick();
							}}
						>
							Upload Resume
						</Button>
					</div>
				</div>
			)}
		</nav>
	);
};

export default Navigation;
