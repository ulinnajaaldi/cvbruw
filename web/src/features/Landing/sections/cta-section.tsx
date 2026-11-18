import type React from "react";
import { Button } from "#/components/ui/button";

const CTASection: React.FC<{
	onUploadClick: () => void;
	onCreateNew: () => void;
}> = ({ onUploadClick, onCreateNew }) => {
	return (
		<section className="border-t border-border bg-muted/30 px-4 py-20">
			<div className="mx-auto max-w-5xl">
				<div className="mx-auto max-w-2xl text-center">
					<h2 className="font-heading text-3xl font-bold tracking-tight md:text-4xl">
						Ready to build your resume?
					</h2>
					<p className="mt-3 text-pretty text-muted-foreground">
						Start from scratch or import an existing PDF. AI optimization is
						optional and uses your own API key.
					</p>
					<div className="mt-8 flex flex-col items-center justify-center gap-3 sm:flex-row">
						<Button size="lg" onClick={onCreateNew}>
							Start from scratch
						</Button>
						<Button size="lg" variant="outline" onClick={onUploadClick}>
							Import from PDF
						</Button>
					</div>
				</div>
			</div>
		</section>
	);
};

export default CTASection;
