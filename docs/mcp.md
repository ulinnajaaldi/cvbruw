# cvbruw MCP server

cvbruw is an ATS-friendly resume generator: one JSON resume document in, a single-column PDF out, with deterministic ATS checks and lexical job-keyword matching on the way. This server exposes that surface to AI agents over the [Model Context Protocol](https://modelcontextprotocol.io), so an agent in Claude Code, Claude Desktop, Cursor or VS Code can draft, revise, check, export and share a resume without opening the editor.

Server name `cvbruw`, version `0.1.0`: 18 tools, 7 resources, 4 prompts.

**Stateless by design.** Every tool takes the resume JSON document and returns the updated document. There is no account, no database, no server-side storage and no session state: where the resume lives (a file, the conversation, the editor) stays up to you.

## Contents

- [Why an MCP for a resume tool](#why-an-mcp-for-a-resume-tool)
- [Connect](#connect)
- [Tools](#tools)
- [Resources](#resources)
- [Prompts](#prompts)
- [Stateless and private](#stateless-and-private)
- [Try it](#try-it)

## Why an MCP for a resume tool

The resume is a plain JSON document (`ResumeData` in `web/src/lib/types.ts`). The editor, the PDF template and the ATS check all read that same shape, so a document an agent builds is immediately editable in the app and renderable by the generator. The MCP layer turns editor actions into typed tool calls and keeps the document in the agent's hands instead of on a server.

## Connect

### Local (stdio)

From the repo root:

```bash
bun run mcp
```

The root `mcp` script is `cd web && bun src/mcp/stdio.ts`; the equivalent direct command is:

```bash
cd web && bun src/mcp/stdio.ts
```

It needs the dependencies installed (`cd web && bun install`). The process speaks MCP on stdin/stdout, so the client must start it — do not run it in a terminal and pipe data in.

Environment variables:

| Variable | Default | Used by |
| --- | --- | --- |
| `CVBRUW_WEB_ORIGIN` | `http://localhost:3000` locally; the request origin on the deployed endpoint | `resume_share_link`, which builds `<origin>/import#resume=...`. It applies to both the stdio server and the HTTP endpoint. |
| `MCP_ALLOWED_ORIGINS` | (remote endpoint only) | Comma-separated additional browser origins allowed to call the deployed HTTP endpoint. Same-origin requests and requests without an `Origin` header (CLI, desktop clients, server-to-server) are always allowed. |

Copy-paste config samples live in `docs/mcp/`:

| Client | Sample | Where it goes |
| --- | --- | --- |
| Claude Code | repo root `.mcp.json` (snippet below) | `.mcp.json` at the repo root |
| Claude Desktop | [`docs/mcp/claude-desktop.json`](mcp/claude-desktop.json) | `~/Library/Application Support/Claude/claude_desktop_config.json` on macOS, `%APPDATA%\Claude\claude_desktop_config.json` on Windows |
| Cursor | [`docs/mcp/cursor.json`](mcp/cursor.json) | `.cursor/mcp.json` in the project, or `~/.cursor/mcp.json` globally |
| VS Code (Copilot agent mode) | [`docs/mcp/vscode.json`](mcp/vscode.json) | `.vscode/mcp.json` in the workspace |

**What to replace in the samples.** Swap `/absolute/path/to/cvbruw/web/src/mcp/stdio.ts` for the absolute path to `web/src/mcp/stdio.ts` in your clone (for example `/Users/you/code/cvbruw/web/src/mcp/stdio.ts`). The path is absolute because several clients do not support a working-directory field. If the target file already lists other servers, merge the `cvbruw` entry into the existing `mcpServers` (or `servers`) object instead of replacing the file. The `env` block is optional: `CVBRUW_WEB_ORIGIN` sets the origin used in share links.

**Claude Code.** The repo ships a project-scoped `.mcp.json` at its root:

```json
{
	"mcpServers": {
		"cvbruw": {
			"command": "bun",
			"args": ["run", "mcp"]
		}
	}
}
```

Claude Code starts project servers from the repo root, so `bun run mcp` resolves the root script — no working directory and no absolute path needed. If your checkout lacks the file, add it. When writing your own config, `args` may also be the absolute path to `web/src/mcp/stdio.ts`. Open Claude Code in the repo, approve the project server when prompted, then run `/mcp` to confirm the connection.

**Claude Desktop.** Paste `docs/mcp/claude-desktop.json` into the config file, replace the absolute script path, restart the app. The server and its tools appear in the tools menu.

**Cursor.** Copy `docs/mcp/cursor.json` to `.cursor/mcp.json` (or the global path), replace the absolute script path, reload the window, and enable the server when Cursor asks.

**VS Code.** Copy `docs/mcp/vscode.json` to `.vscode/mcp.json`, replace the absolute script path, then run **MCP: List Servers → cvbruw → Start** from the command palette.

### Remote (Streamable HTTP)

The deployed app serves the same surface at:

```
https://cvbrew.potaru.tech/mcp
```

`POST` for requests, `GET` for the optional event stream, `DELETE` for clients that close sessions. It is stateless and speaks both the `2026-07-28` protocol revision and `2025`-era legacy clients. There is no authentication; the deployment's `MCP_ALLOWED_ORIGINS` allow-list gates browser origins. Share links default to the origin serving the request; set `CVBRUW_WEB_ORIGIN` to override it (for example behind a proxy or on a custom domain).

Claude Code:

```bash
claude mcp add --transport http cvbruw https://cvbrew.potaru.tech/mcp
```

Any Streamable HTTP client accepts the equivalent config:

```json
{
	"mcpServers": {
		"cvbruw": {
			"type": "http",
			"url": "https://cvbrew.potaru.tech/mcp"
		}
	}
}
```

Use the remote endpoint when the agent cannot run the repo locally. The same origin also serves `/llms.txt` and `/schema.json` for clients that do not speak MCP.

## Tools

Every tool is listed below. `resume` is always the full resume document object (`resume_validate` also accepts a JSON string). Each mutating tool returns the new document — keep it and pass it to the next call.

| # | Tool | What it does | Arguments | Returns |
| --- | --- | --- | --- | --- |
| 1 | `cvbruw_info` | Server and app metadata, endpoints, resource list, privacy note. | none | info object |
| 2 | `resume_create` | Blank resume with the default sections (work and education timeline, freeform Other). | `name?`, `title?` | `ok`, `resume`, `next` |
| 3 | `resume_get_outline` | Token-cheap summary: basics, section ids/types/visibility, item labels with indexes, counts. Use it to plan edits to a long document. | `resume` | `ok`, `outline` |
| 4 | `resume_validate` | Normalizes foreign or legacy JSON and reports warnings for dropped sections or renamed ids. | `resume` | `ok`, `warnings`, `resume` |
| 5 | `resume_update_basics` | Patch header fields; `links` replaces the link list when provided. | `resume`, `patch` | `ok`, `summary`, `resume` |
| 6 | `resume_add_section` | Add a timeline or freeform section; the id is slugified from the title unless passed. | `resume`, `title`, `type`, `id?`, `position?` | `ok`, `summary`, `resume` |
| 7 | `resume_update_section` | Rename a section or show/hide it (`enabled: false` hides it and keeps the data). | `resume`, `sectionId`, `title?`, `enabled?` | `ok`, `summary`, `resume` |
| 8 | `resume_remove_section` | Delete a section and its entries. | `resume`, `sectionId` | `ok`, `summary`, `resume` |
| 9 | `resume_move_section` | Reorder a section; positions are 0-based and clamp into range. | `resume`, `sectionId`, `position` | `ok`, `summary`, `resume` |
| 10 | `resume_add_item` | Insert an entry in a section; the shape must match the section type. | `resume`, `sectionId`, `item`, `index?` | `ok`, `summary`, `resume` |
| 11 | `resume_update_item` | Merge-patch one entry; passing `highlights` replaces the bullet list. | `resume`, `sectionId`, `index`, `patch` | `ok`, `summary`, `resume` |
| 12 | `resume_remove_item` | Delete one entry. | `resume`, `sectionId`, `index` | `ok`, `summary`, `resume` |
| 13 | `resume_move_item` | Reorder an entry inside its section; positions are 0-based and clamp into range. | `resume`, `sectionId`, `from`, `to` | `ok`, `summary`, `resume` |
| 14 | `resume_apply_operations` | Apply a batch of operations in order; the first invalid operation aborts the batch. | `resume`, `operations` | `ok`, `log`, `resume` |
| 15 | `resume_ats_check` | Deterministic ATS readiness issues. No AI, no network. | `resume` | `ok`, `readyToExport`, `counts`, `issues` |
| 16 | `resume_job_match` | Lexical keyword coverage of the resume against a job description (top 30 terms by default). | `resume`, `jobDescription`, `limit?` (1-80) | `ok`, `keywordCount`, `coverage`, `matched`, `missing` |
| 17 | `resume_export_pdf` | Render the single-column PDF with the same template the app uses. | `resume`, `outputPath?` (stdio only) | PDF resource block + JSON summary |
| 18 | `resume_share_link` | URL that opens the document in the web editor. | `resume` | `ok`, `url`, `chars`, `note?` |

Unknown section ids, out-of-range indexes and shape mismatches (a freeform item in a timeline section) return a tool error that names the valid ids or index range instead of guessing.

### Document shapes

```json
{
	"basics": {
		"name": "Jane Doe",
		"phone": "+1-555-010-2030",
		"email": "jane@example.com",
		"links": [
			{ "label": "github.com/janedoe", "url": "https://github.com/janedoe" }
		],
		"location": "Portland, OR",
		"title": "Senior Frontend Engineer",
		"summary": "Frontend engineer with 7 years building performance-critical web apps."
	},
	"sections": [
		{
			"id": "work",
			"title": "Work Experience",
			"type": "timeline",
			"enabled": true,
			"items": [
				{
					"organization": "Acme Corp",
					"location": "Remote",
					"dateStart": "Jan 2021",
					"dateEnd": "Present",
					"role": "Staff Frontend Engineer",
					"highlights": ["one achievement per string"]
				}
			]
		},
		{
			"id": "other",
			"title": "Other",
			"type": "freeform",
			"enabled": true,
			"items": [
				{ "label": "Technical Skills", "text": "TypeScript, React, Vite" }
			]
		}
	]
}
```

- All fields are strings; dates are free text (`"Jan 2023"`, `"Present"`). Array order is render order — conventionally newest first.
- `basics.title` is an optional subtitle. `TimelineItem.location` is optional.
- `type` decides the item shape: timeline items have `organization, location?, dateStart, dateEnd, role, highlights[]`; freeform items have `label, text`.
- `enabled: false` hides a section from the preview and PDF without deleting it. A missing `enabled` counts as visible.
- Normalization is tolerant: missing strings become `""`, unknown section types are dropped with a warning, and duplicate section ids are suffixed.

### Batch operations

`resume_apply_operations` takes an ordered `operations` array. Each object carries an `op` discriminator:

| `op` | Fields |
| --- | --- |
| `update_basics` | `patch` |
| `add_section` | `title`, `type`, `id?`, `position?` |
| `update_section` | `sectionId`, `title?`, `enabled?` |
| `remove_section` | `sectionId` |
| `move_section` | `sectionId`, `position` |
| `add_item` | `sectionId`, `item`, `index?` |
| `update_item` | `sectionId`, `index`, `patch` |
| `remove_item` | `sectionId`, `index` |
| `move_item` | `sectionId`, `from`, `to` |

Indexes are 0-based and match the outline. `move_section` and `move_item` clamp positions into the valid range.

### Result shapes

Results are compact JSON in the first text block.

Mutations — `resume_update_basics`, `resume_add_section`, `resume_update_section`, `resume_remove_section`, `resume_move_section`, `resume_add_item`, `resume_update_item`, `resume_remove_item`, `resume_move_item`:

```json
{
	"ok": true,
	"summary": "Updated basics: name, email.",
	"resume": { "basics": { "...": "..." }, "sections": [] }
}
```

`resume_create` additionally returns next-step hints:

```json
{
	"ok": true,
	"resume": { "basics": { "...": "..." }, "sections": [] },
	"next": ["..."]
}
```

`resume_get_outline` returns `{ "ok": true, "outline": { ... } }` where `outline` is `basics` (name, title, email, phone, location, linkCount, summary), `sections` (each with id, title, type, enabled, itemCount and items as index/label pairs) and `counts` (sections, enabledSections, items, highlights). `resume_validate` returns `{ "ok": true, "warnings": [], "resume": { ... } }`.

`resume_apply_operations` returns `{ "ok": true, "log": ["one line per operation"], "resume": { ... } }`.

`resume_ats_check`:

```json
{
	"ok": false,
	"readyToExport": false,
	"counts": { "error": 1, "warning": 2, "info": 0 },
	"issues": [
		{
			"id": "ats-warning-empty-phone",
			"severity": "warning",
			"message": "Add a phone number.",
			"sectionId": "work",
			"itemIndex": 0
		}
	]
}
```

`ok` and `readyToExport` are true when there are no `error` issues. `sectionId` and `itemIndex` appear only when the issue points at a section or entry.

`resume_job_match`:

```json
{
	"ok": true,
	"keywordCount": 3,
	"coverage": 0.67,
	"matched": ["react", "typescript"],
	"missing": ["design"]
}
```

Matching is lexical (whole-token, case-insensitive) — it is a gap finder, not a hiring prediction. `limit` (1-80) caps how many keywords are extracted; the default is 30.

`resume_export_pdf` returns a JSON summary plus the PDF itself:

```json
{
	"ok": true,
	"mimeType": "application/pdf",
	"fileName": "jane-doe-resume.pdf",
	"bytes": 21833,
	"savedTo": null
}
```

The second content block is a resource at `cvbruw://exports/jane-doe-resume.pdf` (`application/pdf`) carrying the base64 PDF. On the local stdio server `outputPath` writes the file and `savedTo` reports the path; the HTTP endpoint ignores `outputPath` and returns the resource block only.

`resume_share_link` returns `{ "ok": true, "url": "<origin>/import#resume=...", "chars": 4512 }` (`note` appears when the document is large enough to warn about URL length).

`cvbruw_info` returns `{ name, version, description, mode, origin, web: { editor, import, mcp, llms }, resources, prompts, tools, privacy }`.

## Resources

| URI | MIME | Content |
| --- | --- | --- |
| `cvbruw://schema` | application/json | JSON Schema (draft 2020-12) of the resume document — the machine-readable contract. Also served at `/schema.json`, generated from `web/src/mcp/schema.ts` with `cd web && bun run mcp:schema`; a drift test fails when the committed file is stale. |
| `cvbruw://authoring-guide` | text/markdown | How to write ATS-strong content: structure, bullets, tone, field rules. |
| `cvbruw://ats-rules` | text/markdown | Every deterministic check `resume_ats_check` runs, with thresholds. |
| `cvbruw://sample-resume` | application/json | Canonical example document to copy from. |
| `cvbruw://skills` | application/json | Builtin resume-review skills: ids, names, descriptions. |
| `cvbruw://skills/{id}` | text/markdown | Full text of one builtin skill. Current ids: `frontend-resume-refactor`, `backend-fullstack-resume-refactor`. |
| `cvbruw://app` | application/json | App metadata, editor URL on this deployment, privacy note. |

Resources are static; read them at the start of a session rather than asking the agent to guess.

## Prompts

| Prompt | Arguments | Use |
| --- | --- | --- |
| `write-resume` | `name?`, `targetRole?`, `background?` | Scaffold a resume from scratch. |
| `improve-resume` | `resume` | Review and rewrite an existing document. |
| `tailor-to-job` | `resume`, `jobDescription` | Retarget existing content to a job description. |
| `ats-review` | `resume` | Walk the deterministic ATS findings. |

Prompt arguments are strings; `resume` is the document serialized as JSON. A prompt renders instructions into the conversation — the agent still calls the tools to apply changes.

## Stateless and private

- No server-side storage: no accounts, no database, no session state. Each request carries the whole resume and returns the whole resume.
- The remote endpoint processes documents per request; the MCP layer persists nothing.
- PDFs render on demand from the document you send.
- Share links put the document in the URL **fragment** (`#resume=<base64url>`). Fragments are never sent to the server; the editor decodes it in the browser and saves the resume to local IndexedDB. The link is as sensitive as the resume itself.
- The ATS check and job match are deterministic and offline — lexical matching, no AI calls.
- Your MCP client and its model see the document: it is the tool payload. Do not pass data you would not put in the conversation, and pass a trimmed copy when that is enough.

## Try it

A full loop — feed the returned document into the next step. Any MCP client works.

1. **Create.** `resume_create` with `{ "name": "Jane Doe", "title": "Senior Frontend Engineer" }` returns `{ ok, resume, next }` with empty Work Experience, Education & Training and Other sections.
2. **Set the header.** `resume_update_basics` with `{ "resume": <doc>, "patch": { "name": "Jane Doe", "email": "jane@example.com", "phone": "+1-555-010-2030", "location": "Portland, OR", "summary": "Frontend engineer with 7 years...", "links": [{ "label": "github.com/janedoe", "url": "https://github.com/janedoe" }] } }`.
3. **Add an entry.** `resume_add_item` with `{ "resume": <doc>, "sectionId": "work", "item": { "organization": "Acme Corp", "location": "Remote", "dateStart": "Jan 2021", "dateEnd": "Present", "role": "Staff Frontend Engineer", "highlights": ["Cut LCP from 4.1s to 1.3s by code-splitting the React bundle and preloading critical fonts", "Led a 5-engineer migration from CRA to Vite, cutting CI build time from 11 to 3 minutes"] } }`.
4. **Check.** `resume_ats_check` with `{ "resume": <doc> }` — clear errors first, then warnings. `resume_get_outline` confirms ids, indexes and visibility before the next edit; `resume_job_match` with the target posting shows missing keywords.
5. **Export.** `resume_export_pdf` with `{ "resume": <doc> }` returns the PDF resource block; decode the base64 blob to save it as `jane-doe-resume.pdf`. On local stdio, pass `outputPath` to have the server write the file.
6. **Share.** `resume_share_link` with `{ "resume": <doc> }` returns `http://localhost:3000/import#resume=...`; open it and the editor imports the document and opens it for editing. Set `CVBRUW_WEB_ORIGIN` to the deployed origin for production share links.

Steps 3–4 can be batched with one `resume_apply_operations` call; the op log reports what changed.

## Implementation map

- MCP server: `web/src/mcp/` (tools, resources, prompts, stdio entry, HTTP handler). Schema source: `web/src/mcp/schema.ts`.
- Client config samples: `docs/mcp/`.
- Static agent files served by the app: `/llms.txt`, `/schema.json` (generated by `cd web && bun run mcp:schema`; the drift test guards it), `/mcp`.
- Resume contract: `web/src/lib/types.ts`. ATS checks: `web/src/lib/ats-check.ts`. Job matching: `web/src/lib/job-match.ts`. PDF template: `packages/generator/src/template.tsx`.
