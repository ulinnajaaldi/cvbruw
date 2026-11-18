import type React from "react";
import { Button } from "#/components/ui/button";
import { EditorPreview } from "../components/editor-preview";

const HeroSection: React.FC<{
	onUploadClick: () => void;
	onCreateNew: () => void;
}> = ({ onUploadClick, onCreateNew }) => {
	return (
		<section className="px-4 pb-16 pt-20 md:pt-28">
			<div className="mx-auto max-w-5xl">
				<div className="mx-auto max-w-3xl text-center">
					<p className="mb-4 animate-fade-up font-mono text-xs font-semibold uppercase tracking-widest text-blue-600 opacity-0">
						ATS resume maker for software engineers
					</p>
					<h1 className="animate-fade-up animate-delay-100 text-balance font-heading text-4xl font-bold tracking-tight opacity-0 md:text-5xl">
						Your resume, built to pass the bots.
					</h1>
					<p className="animate-fade-up animate-delay-200 mx-auto mt-6 max-w-xl text-pretty text-lg text-muted-foreground">
						Build an ATS-friendly resume for software engineering roles from
						scratch, or import an existing PDF. AI optimization is optional and
						runs on your own API key.
					</p>
					<div className="animate-fade-up animate-delay-300 mt-8 flex flex-col items-center justify-center gap-3 opacity-0 sm:flex-row">
						<Button size="lg" onClick={onCreateNew}>
							Start from scratch
						</Button>
						<Button size="lg" variant="outline" onClick={onUploadClick}>
							Import from PDF
						</Button>
					</div>
					<p className="mt-4 text-xs text-muted-foreground">
						No account. Your resume is stored in your browser.
					</p>
				</div>

				<div className="animate-fade-up animate-delay-400 opacity-0">
					<EditorPreview />
				</div>
			</div>
		</section>
	);
};

export default HeroSection;
