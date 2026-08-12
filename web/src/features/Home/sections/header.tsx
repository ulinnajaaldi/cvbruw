import { Link, useNavigate } from "@tanstack/react-router";
import { MoreHorizontal, Plus, Trash2, Check } from "lucide-react";
import { Button } from "#/components/ui/button";
import { Menu, MenuItem, MenuPopup, MenuTrigger } from "#/components/ui/menu";
import type { ChangeSet } from "#/lib/changes";
import type { SavedResume } from "#/lib/db";
import type { SaveStatus } from "../types";

interface HeaderProps {
	saveStatus: SaveStatus;
	resumes: SavedResume[];
	changes: ChangeSet;
	onNewResume: () => void;
	onDeleteClick: () => void;
	onMarkReviewed: () => void;
	onDownload: () => void;
	downloading: boolean;
}

export function Header({
	saveStatus,
	resumes,
	changes,
	onNewResume,
	onDeleteClick,
	onMarkReviewed,
	onDownload,
	downloading,
}: HeaderProps) {
	const navigate = useNavigate();

	return (
		<header className="shrink-0 border-b border-border px-4 py-2.5 flex items-center justify-between gap-3">
			<div className="flex items-center gap-3 min-w-0">
				<Link
					to="/"
					className="shrink-0 text-xs text-muted-foreground hover:text-foreground transition-colors"
				>
					← Back
				</Link>
				<div className="min-w-0">
					<h1 className="text-sm font-semibold truncate">CVBRUW</h1>
					<div className="flex items-center gap-1.5">
						<span
							className={`size-1.5 rounded-full shrink-0 ${
								saveStatus === "saving"
									? "bg-amber-500"
									: saveStatus === "saved"
										? "bg-emerald-500"
										: "bg-muted-foreground/40"
							}`}
						/>
						<p className="text-[11px] text-muted-foreground">
							{saveStatus === "saving" && "Saving…"}
							{saveStatus === "saved" && "Saved"}
							{saveStatus === "idle" && "Not saved yet"}
						</p>
					</div>
				</div>
			</div>

			<div className="flex items-center gap-1.5 shrink-0">
				<Menu>
					<MenuTrigger render={<Button variant="ghost" size="sm" />}>
						Resume
					</MenuTrigger>
					<MenuPopup align="start">
						{resumes.length === 0 && (
							<MenuItem disabled>No saved resumes</MenuItem>
						)}
						{resumes.map((r) => (
							<MenuItem
								key={r.id}
								onClick={() => {
									navigate({
										to: "/editor",
										search: { resumeId: r.id },
									});
								}}
								className="min-w-32"
							>
								<div className="flex flex-col min-w-0">
									<span className="truncate text-sm">{r.name}</span>
									<span className="text-xs text-muted-foreground">
										{new Date(r.updatedAt).toLocaleDateString()}
									</span>
								</div>
							</MenuItem>
						))}
					</MenuPopup>
				</Menu>

				<Menu>
					<MenuTrigger render={<Button variant="ghost" size="icon" className="size-8" />}>
						<MoreHorizontal className="size-4" />
					</MenuTrigger>
					<MenuPopup align="end">
						<MenuItem onClick={onNewResume}>
							<Plus className="size-4 mr-2" />
							New resume
						</MenuItem>
						{changes.hasChanges && (
							<MenuItem onClick={onMarkReviewed}>
								<Check className="size-4 mr-2" />
								Mark reviewed
							</MenuItem>
						)}
						<MenuItem onClick={onDeleteClick} className="text-destructive">
							<Trash2 className="size-4 mr-2" />
							Delete
						</MenuItem>
					</MenuPopup>
				</Menu>

				<Button onClick={onDownload} disabled={downloading} size="sm">
					{downloading ? "Generating…" : "Download PDF"}
				</Button>
			</div>
		</header>
	);
}
