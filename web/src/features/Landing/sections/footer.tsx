import type React from "react";

const Footer: React.FC = () => {
	return (
		<footer className="border-t border-border px-4 py-8">
			<div className="mx-auto flex max-w-5xl flex-col items-center justify-between gap-4 sm:flex-row">
				<p className="text-xs text-muted-foreground">&copy; 2026 CVBRUW</p>
				<div className="flex gap-4">
					<a
						href="#privacy"
						className="text-xs text-muted-foreground transition-colors hover:text-foreground"
					>
						Privacy
					</a>
					<a
						href="https://github.com"
						target="_blank"
						rel="noopener noreferrer"
						className="text-xs text-muted-foreground transition-colors hover:text-foreground"
					>
						Source code
					</a>
					<a
						href="mailto:contact@cvbruw.com"
						className="text-xs text-muted-foreground transition-colors hover:text-foreground"
					>
						Contact
					</a>
				</div>
			</div>
		</footer>
	);
};

export default Footer;
