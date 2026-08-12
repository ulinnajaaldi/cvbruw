import type React from "react";
import { Button } from "#/components/ui/button";

const HeroSection: React.FC<{
	onUploadClick: () => void;
	onCreateNew: () => void;
}> = ({ onUploadClick, onCreateNew }) => {
	return (
		<section className="px-4 pb-20 pt-24 md:pt-32">
			<div className="mx-auto max-w-3xl text-center">
				<p className="opacity-0 animate-fade-up mb-4 text-xs font-semibold uppercase tracking-widest text-blue-600">
					ATS-optimized resume maker
				</p>
				<h1 className="opacity-0 animate-fade-up animate-delay-100 font-heading text-4xl font-bold tracking-tight md:text-5xl">
					Your resume, built to pass the bots.
				</h1>
				<p className="opacity-0 animate-fade-up animate-delay-200 mx-auto mt-6 max-w-xl text-lg text-muted-foreground">
					Create an ATS-friendly resume from scratch, or import an existing PDF.
					AI-powered optimization available as a bonus.
				</p>
				<div className="opacity-0 animate-fade-up animate-delay-300 mt-8 flex flex-col items-center justify-center gap-3 sm:flex-row">
					<Button size="lg" onClick={onCreateNew}>
						Start from scratch
					</Button>
					<Button size="lg" variant="outline" onClick={onUploadClick}>
						Import from PDF
					</Button>
				</div>
			</div>
		</section>
	);
};

export default HeroSection;
