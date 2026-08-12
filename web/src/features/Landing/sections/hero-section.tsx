import type React from "react";
import { Button } from "#/components/ui/button";

const HeroSection: React.FC<{
	onUploadClick: () => void;
}> = ({ onUploadClick }) => {
	return (
		<section className="px-4 pb-20 pt-24 md:pt-32">
			<div className="mx-auto max-w-3xl text-center">
				<p className="opacity-0 animate-fade-up mb-4 text-xs font-semibold uppercase tracking-widest text-blue-600">
					AI-powered resume builder
				</p>
				<h1 className="opacity-0 animate-fade-up animate-delay-100 font-heading text-4xl font-bold tracking-tight md:text-5xl">
					Built for the machines that read your resume first.
				</h1>
				<p className="opacity-0 animate-fade-up animate-delay-200 mx-auto mt-6 max-w-xl text-lg text-muted-foreground">
					Your resume passes through applicant tracking systems before any human
					sees it. We optimize for both.
				</p>
				<div className="opacity-0 animate-fade-up animate-delay-300 mt-8 flex flex-col items-center justify-center gap-3 sm:flex-row">
					<Button size="lg" onClick={onUploadClick}>
						Upload Resume PDF
					</Button>
					<a
						href="#how-it-works"
						aria-label="Learn more about how CVBRUW works"
						className="inline-flex h-10 items-center justify-center rounded-md px-4 text-sm font-medium text-muted-foreground transition-colors hover:text-foreground"
					>
						Learn more
					</a>
				</div>
			</div>
		</section>
	);
};

export default HeroSection;
