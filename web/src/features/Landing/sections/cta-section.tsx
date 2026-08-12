import type React from "react";
import { Button } from "#/components/ui/button";

const CTASection: React.FC<{ onUploadClick: () => void }> = ({
	onUploadClick,
}) => {
	return (
		<section className="border-t border-border bg-muted/30 px-4 py-20">
			<div className="mx-auto max-w-2xl text-center">
				<h2 className="font-heading text-3xl font-bold tracking-tight md:text-4xl">
					Ready to outsmart the ATS?
				</h2>
				<p className="mt-3 text-muted-foreground">
					Upload your resume and see what changes the machines would make.
				</p>
				<div className="mt-8">
					<Button size="lg" onClick={onUploadClick}>
						Upload Resume PDF
					</Button>
				</div>
			</div>
		</section>
	);
};

export default CTASection;
