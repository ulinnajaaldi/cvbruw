import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { useEffect, useRef, useState } from "react";
import { buttonVariants } from "#/components/ui/button";
import { Spinner } from "#/components/ui/spinner";
import { saveResume } from "#/lib/db";
import { decodeResumeHash } from "#/lib/resume-link";

/** Very long URLs get truncated somewhere; warn but still try the import. */
const MAX_HASH_WARN_LENGTH = 30_000;

export const Route = createFileRoute("/import")({
	component: ImportRoute,
});

function ImportRoute() {
	const navigate = useNavigate();
	const started = useRef(false);
	const [error, setError] = useState<string | null>(null);

	useEffect(() => {
		// React StrictMode runs effects twice; only the first run may import.
		if (started.current) return;
		started.current = true;

		const hash = window.location.hash;
		if (hash.length > MAX_HASH_WARN_LENGTH) {
			console.warn(
				`Import link hash is ${hash.length} characters; very long URLs can be truncated by some browsers.`,
			);
		}

		const result = decodeResumeHash(hash);
		if (!result.ok) {
			setError(result.error);
			return;
		}
		const data = result.data;

		async function importResume() {
			try {
				const saved = await saveResume(
					data,
					data.basics.name || "Imported Resume",
				);
				// Drop the hash first so a refresh cannot import the resume twice.
				window.history.replaceState(null, "", "/import");
				navigate({
					to: "/editor",
					search: { resumeId: saved.id },
					replace: true,
				});
			} catch (err) {
				setError(
					err instanceof Error
						? err.message
						: "Could not save the resume in this browser.",
				);
			}
		}

		importResume();
	}, [navigate]);

	return (
		<div className="flex min-h-dvh items-center justify-center bg-background px-4">
			<div className="w-full max-w-sm rounded-xl border border-border bg-card p-8 text-center shadow-lg">
				{error ? (
					<>
						<h1 className="text-base font-semibold">Import failed</h1>
						<p className="mt-2 text-sm text-muted-foreground">{error}</p>
						<div className="mt-5">
							<Link to="/" className={buttonVariants({ size: "sm" })}>
								Go to home
							</Link>
						</div>
					</>
				) : (
					<>
						<Spinner className="mx-auto size-6 text-muted-foreground" />
						<p className="mt-3 text-sm text-muted-foreground">
							Importing resume...
						</p>
					</>
				)}
			</div>
		</div>
	);
}
