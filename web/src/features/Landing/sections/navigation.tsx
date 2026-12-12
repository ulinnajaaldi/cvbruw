import { Link } from "@tanstack/react-router";
import { Menu, X } from "lucide-react";
import { useState } from "react";
import { buttonVariants } from "#/components/ui/button";

const Navigation = ({ hasResumes }: { hasResumes: boolean }) => {
	const [mobileOpen, setMobileOpen] = useState(false);

	return (
		<nav className="sticky top-0 z-50 border-b border-border bg-background/80 px-4 backdrop-blur-sm">
			<div className="mx-auto flex h-14 max-w-5xl items-center justify-between">
				<Link to="/" className="text-lg font-bold tracking-tight">
					CVBRUW
				</Link>

				<div className="hidden items-center gap-5 md:flex">
					<a
						href="#how-it-works"
						className="text-sm text-muted-foreground transition-colors hover:text-foreground"
					>
						How it works
					</a>
					<a
						href="#mcp"
						className="text-sm text-muted-foreground transition-colors hover:text-foreground"
					>
						MCP
					</a>
					<a
						href="#privacy"
						className="text-sm text-muted-foreground transition-colors hover:text-foreground"
					>
						Privacy
					</a>
					{hasResumes && (
						<Link to="/editor" className={buttonVariants({ size: "sm" })}>
							Open editor
						</Link>
					)}
				</div>

				<button
					type="button"
					className="flex size-9 items-center justify-center rounded-lg text-muted-foreground transition-colors hover:bg-accent hover:text-foreground md:hidden"
					onClick={() => setMobileOpen(!mobileOpen)}
					aria-label={mobileOpen ? "Close menu" : "Open menu"}
					aria-expanded={mobileOpen}
				>
					{mobileOpen ? <X className="size-5" /> : <Menu className="size-5" />}
				</button>
			</div>

			{mobileOpen && (
				<div className="border-t border-border bg-background pb-4 pt-2 md:hidden">
					<div className="flex flex-col gap-1">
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
									.getElementById("mcp")
									?.scrollIntoView({ behavior: "smooth" });
							}}
						>
							MCP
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
							<Link
								to="/editor"
								className={buttonVariants({
									size: "sm",
									className: "mt-2",
								})}
								onClick={() => setMobileOpen(false)}
							>
								Open editor
							</Link>
						)}
					</div>
				</div>
			)}
		</nav>
	);
};

export default Navigation;
