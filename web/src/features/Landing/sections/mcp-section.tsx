import {
	ArrowUpRight,
	Braces,
	Check,
	Copy,
	Globe,
	Terminal as TerminalIcon,
} from "lucide-react";
import type React from "react";
import { useCallback, useEffect, useRef, useState } from "react";
import { Button } from "#/components/ui/button";
import { toastManager } from "#/components/ui/toast";
import {
	MCP_CAPABILITIES,
	MCP_CLIENTS,
	MCP_DOCS_URL,
	MCP_FALLBACK_ORIGIN,
	MCP_LOCAL_COMMAND,
} from "../config";

type CopyKind = "endpoint" | "command" | "config";

const codeClass =
	"min-w-0 flex-1 truncate rounded-md border border-border bg-muted/60 px-2.5 py-1.5 font-mono text-xs text-foreground";

const linkClass =
	"inline-flex items-center gap-1 text-muted-foreground underline underline-offset-4 hover:text-foreground";

const McpSection: React.FC = () => {
	const [origin, setOrigin] = useState(MCP_FALLBACK_ORIGIN);
	const [copied, setCopied] = useState<CopyKind | null>(null);
	const resetTimer = useRef<ReturnType<typeof setTimeout> | null>(null);

	useEffect(() => {
		setOrigin(window.location.origin);
		return () => {
			if (resetTimer.current) clearTimeout(resetTimer.current);
		};
	}, []);

	const endpoint = `${origin.replace(/\/+$/, "")}/mcp`;
	const clientConfig = `{
  "mcpServers": {
    "cvbruw": { "type": "http", "url": "${endpoint}" }
  }
}`;

	const copy = useCallback(
		async (kind: CopyKind, value: string, title: string) => {
			try {
				await navigator.clipboard.writeText(value);
				setCopied(kind);
				if (resetTimer.current) clearTimeout(resetTimer.current);
				resetTimer.current = setTimeout(() => setCopied(null), 2000);
				toastManager.add({ type: "success", title });
			} catch {
				toastManager.add({
					type: "error",
					title: "Could not copy",
					description: "Select the text and copy it manually.",
				});
			}
		},
		[],
	);

	return (
		<section id="mcp" className="border-t border-border px-4 py-20">
			<div className="mx-auto max-w-5xl">
				<div className="mb-12 text-center">
					<div className="mb-5 flex justify-center">
						<span className="inline-flex items-center gap-2 rounded-full border border-blue-600/20 bg-blue-600/5 px-3 py-1 font-mono text-[11px] font-semibold uppercase tracking-wider text-blue-700 dark:text-blue-300">
							<span className="relative flex size-1.5" aria-hidden="true">
								<span className="absolute inline-flex size-full animate-ping rounded-full bg-blue-600 opacity-60 motion-reduce:animate-none" />
								<span className="relative inline-flex size-1.5 rounded-full bg-blue-600" />
							</span>
							MCP server · ready
						</span>
					</div>
					<h2 className="text-balance font-heading text-3xl font-bold tracking-tight md:text-4xl">
						Let your own agent write the resume
					</h2>
					<p className="mx-auto mt-3 max-w-2xl text-pretty text-muted-foreground">
						CVBRUW runs an MCP server in the cloud at this site. Point Claude
						Code, Claude Desktop, Cursor or VS Code at the endpoint below and
						the agent drafts, edits, runs the ATS check and exports the same
						resume JSON you edit here — no local setup, no account, no CVBRUW
						key, nothing stored server-side.
					</p>
				</div>

				<div className="grid items-stretch gap-6 md:grid-cols-[1.15fr_1fr]">
					<div className="flex min-w-0 flex-col gap-4 rounded-xl border border-dashed border-border bg-muted/50 p-5 sm:p-7">
						<div className="space-y-2.5">
							<div>
								<p className="flex items-center gap-1.5 font-mono text-[11px] font-semibold uppercase tracking-wider text-blue-600">
									<Globe className="size-3.5" aria-hidden="true" />
									Cloud endpoint
								</p>
								<p className="text-xs text-muted-foreground">
									Hosted with the deployed app. Streamable HTTP and stateless,
									so there is nothing to install.
								</p>
							</div>
							<div className="flex items-center gap-2">
								<code className={codeClass} title={endpoint}>
									{endpoint}
								</code>
								<Button
									size="sm"
									variant="outline"
									aria-label="Copy MCP endpoint URL"
									onClick={() => copy("endpoint", endpoint, "Endpoint copied")}
								>
									{copied === "endpoint" ? (
										<Check className="size-3.5" />
									) : (
										<Copy className="size-3.5" />
									)}
									{copied === "endpoint" ? "Copied" : "Copy"}
								</Button>
							</div>
						</div>

						<div className="space-y-2.5">
							<div>
								<p className="flex items-center gap-1.5 font-mono text-[11px] font-semibold uppercase tracking-wider text-blue-600">
									<TerminalIcon className="size-3.5" aria-hidden="true" />
									Local stdio (optional)
								</p>
								<p className="text-xs text-muted-foreground">
									Prefer a local process? Run the same server from the repo for
									desktop clients on your machine.
								</p>
							</div>
							<div className="flex items-center gap-2">
								<code className={codeClass} title={MCP_LOCAL_COMMAND}>
									<span className="text-muted-foreground select-none">$ </span>
									{MCP_LOCAL_COMMAND}
								</code>
								<Button
									size="sm"
									variant="outline"
									aria-label="Copy local MCP command"
									onClick={() =>
										copy("command", MCP_LOCAL_COMMAND, "Command copied")
									}
								>
									{copied === "command" ? (
										<Check className="size-3.5" />
									) : (
										<Copy className="size-3.5" />
									)}
									{copied === "command" ? "Copied" : "Copy"}
								</Button>
							</div>
						</div>

						<div className="min-w-0 space-y-2.5">
							<div className="flex items-start justify-between gap-2">
								<div>
									<p className="flex items-center gap-1.5 font-mono text-[11px] font-semibold uppercase tracking-wider text-blue-600">
										<Braces className="size-3.5" aria-hidden="true" />
										Client config
									</p>
									<p className="text-xs text-muted-foreground">
										Paste it into Claude Desktop, Cursor, VS Code or any
										remote-MCP client.
									</p>
								</div>
								<Button
									size="sm"
									variant="outline"
									aria-label="Copy MCP client config"
									onClick={() =>
										copy("config", clientConfig, "Client config copied")
									}
								>
									{copied === "config" ? (
										<Check className="size-3.5" />
									) : (
										<Copy className="size-3.5" />
									)}
									{copied === "config" ? "Copied" : "Copy"}
								</Button>
							</div>
							<pre className="max-w-full whitespace-pre-wrap break-words rounded-md border border-border bg-muted/60 px-2.5 py-2 font-mono text-[11px] leading-relaxed text-foreground">
								{clientConfig}
							</pre>
						</div>

						<p className="mt-auto border-t border-border/70 pt-4 text-sm leading-relaxed text-muted-foreground">
							The whole toolkit is open source and versioned with the app:{" "}
							<a
								href={MCP_DOCS_URL}
								target="_blank"
								rel="noopener noreferrer"
								className="font-medium text-foreground underline underline-offset-4"
							>
								read the setup guide
							</a>
							.
						</p>
					</div>

					<div className="flex min-w-0 flex-col gap-3">
						{MCP_CAPABILITIES.map((capability, index) => (
							<div
								key={capability.title}
								className={`flex items-start gap-3 rounded-lg border border-border bg-card p-3 transition-colors hover:bg-accent/50 animate-fade-up animate-delay-${(index + 1) * 100} opacity-0`}
							>
								<div className="mt-0.5 flex size-5 shrink-0 items-center justify-center rounded-full bg-blue-600/10">
									<capability.icon
										className="size-3 text-blue-600"
										aria-hidden="true"
									/>
								</div>
								<div className="min-w-0">
									<p className="text-sm font-medium">{capability.title}</p>
									<p className="text-xs text-muted-foreground">
										{capability.description}
									</p>
								</div>
							</div>
						))}
					</div>
				</div>

				<div className="mt-6 flex min-w-0 flex-col gap-4 rounded-xl border border-border bg-card px-5 py-4 sm:flex-row sm:items-center sm:justify-between">
					<div className="flex flex-wrap items-center gap-2">
						<span className="font-mono text-[11px] font-semibold uppercase tracking-wider text-blue-600">
							Works with
						</span>
						{MCP_CLIENTS.map((client) => (
							<span
								key={client}
								className="rounded-md border border-border bg-muted/60 px-2 py-0.5 text-xs text-muted-foreground"
							>
								{client}
							</span>
						))}
					</div>
					<div className="flex flex-wrap items-center gap-x-5 gap-y-2 text-xs font-medium">
						<a
							href={MCP_DOCS_URL}
							target="_blank"
							rel="noopener noreferrer"
							className="inline-flex items-center gap-1 underline underline-offset-4 hover:text-muted-foreground"
						>
							Setup guide
							<ArrowUpRight className="size-3" aria-hidden="true" />
						</a>
						<a
							href="/llms.txt"
							target="_blank"
							rel="noopener noreferrer"
							className={linkClass}
						>
							llms.txt
							<ArrowUpRight className="size-3" aria-hidden="true" />
						</a>
						<a
							href="/schema.json"
							target="_blank"
							rel="noopener noreferrer"
							className={linkClass}
						>
							schema.json
							<ArrowUpRight className="size-3" aria-hidden="true" />
						</a>
					</div>
				</div>
			</div>
		</section>
	);
};

export default McpSection;
