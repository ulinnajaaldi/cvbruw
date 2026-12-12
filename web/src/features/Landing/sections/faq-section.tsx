import type React from "react";

const FAQS = [
	{
		question: "Where is my resume stored?",
		answer:
			"In your browser's IndexedDB. There is no account and no copy in a database. Content leaves only when you export a PDF or run an AI request.",
	},
	{
		question: "Which AI providers are supported?",
		answer:
			"OpenAI, Anthropic Claude, or any OpenAI-compatible endpoint. You bring your own key. It stays in this browser and is sent with each request through our stateless server; we do not keep it.",
	},
	{
		question: "Is CVBRUW free?",
		answer:
			"The editor, preview, ATS check, and PDF export are free. AI suggestions use your own provider account, so your provider bills you directly.",
	},
	{
		question: "What makes it ATS-friendly?",
		answer:
			"One column, standard section headers, selectable text, and no tables or icons. The built-in ATS check flags missing dates, weak structure, page length, and other parser risks before you export.",
	},
	{
		question: "Can my own AI agent work on the resume?",
		answer:
			"Yes. CVBRUW exposes a Model Context Protocol server at /mcp, plus a local stdio server for Claude Desktop, Cursor or VS Code. The agent can create, edit, ATS-check, export and open the resume in this editor. It is stateless: each call carries the resume JSON and nothing is stored server-side.",
	},
];

const FaqSection: React.FC = () => {
	return (
		<section className="border-t border-border px-4 py-20">
			<div className="mx-auto max-w-3xl">
				<div className="mb-10 text-center">
					<h2 className="font-heading text-3xl font-bold tracking-tight md:text-4xl">
						Questions, answered
					</h2>
					<p className="mt-3 text-muted-foreground">
						The details people ask about before trusting a resume tool.
					</p>
				</div>

				<div className="divide-y divide-border rounded-xl border border-border bg-card">
					{FAQS.map((faq) => (
						<details key={faq.question} className="group px-5 py-4">
							<summary className="flex cursor-pointer list-none items-center justify-between gap-4 text-sm font-medium [&::-webkit-details-marker]:hidden">
								{faq.question}
								<span className="text-muted-foreground transition-transform group-open:rotate-45">
									+
								</span>
							</summary>
							<p className="mt-3 max-w-2xl text-sm leading-relaxed text-muted-foreground">
								{faq.answer}
							</p>
						</details>
					))}
				</div>
			</div>
		</section>
	);
};

export default FaqSection;
