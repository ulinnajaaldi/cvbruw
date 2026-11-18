import { CircleAlert, Info, TriangleAlert } from "lucide-react";
import { Button } from "#/components/ui/button";
import {
	Dialog,
	DialogClose,
	DialogDescription,
	DialogFooter,
	DialogHeader,
	DialogPopup,
	DialogTitle,
} from "#/components/ui/dialog";
import type { AtsIssue } from "#/lib/ats-check";

interface ReadinessDialogProps {
	open: boolean;
	onOpenChange: (open: boolean) => void;
	issues: AtsIssue[];
	onDownload: () => void;
}

const SEVERITY_LABEL: Record<
	AtsIssue["severity"],
	{ label: string; icon: React.ElementType }
> = {
	error: { label: "Errors", icon: CircleAlert },
	warning: { label: "Warnings", icon: TriangleAlert },
	info: { label: "Info", icon: Info },
};

const SEVERITY_COLOR: Record<AtsIssue["severity"], string> = {
	error: "text-destructive",
	warning: "text-amber-500",
	info: "text-muted-foreground",
};

export function ReadinessDialog({
	open,
	onOpenChange,
	issues,
	onDownload,
}: ReadinessDialogProps) {
	const bySeverity = (severity: AtsIssue["severity"]) =>
		issues.filter((i) => i.severity === severity);

	return (
		<Dialog open={open} onOpenChange={onOpenChange}>
			<DialogPopup className="max-w-lg">
				<DialogHeader>
					<DialogTitle>Resume readiness</DialogTitle>
					<DialogDescription>
						A quick local check before you download. Nothing leaves your
						browser.
					</DialogDescription>
				</DialogHeader>
				<div className="px-6 pb-4 max-h-[50vh] overflow-auto">
					{issues.length === 0 ? (
						<p className="text-sm">
							No blocking issues found. Your resume is ready to export.
						</p>
					) : (
						<div className="space-y-3">
							{(["error", "warning", "info"] as const).map((severity) => {
								const group = bySeverity(severity);
								if (group.length === 0) return null;
								const { label, icon: Icon } = SEVERITY_LABEL[severity];
								return (
									<section key={severity} className="space-y-1.5">
										<h3
											className={`flex items-center gap-2 text-xs font-semibold ${SEVERITY_COLOR[severity]}`}
										>
											<Icon className="size-4 shrink-0" />
											{label}
										</h3>
										<ul className="text-sm space-y-1">
											{group.map((issue) => (
												<li key={issue.id}>{issue.message}</li>
											))}
										</ul>
									</section>
								);
							})}
						</div>
					)}
				</div>
				<DialogFooter>
					<DialogClose render={<Button variant="ghost" />}>
						Keep editing
					</DialogClose>
					<Button
						onClick={() => {
							onOpenChange(false);
							onDownload();
						}}
					>
						Download anyway
					</Button>
				</DialogFooter>
			</DialogPopup>
		</Dialog>
	);
}
