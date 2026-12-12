# cvbruw

ATS-friendly resume generator. Bring your own AI.

## Quick Start

```bash
git clone https://github.com/{user}/cvbruw.git
cd cvbruw/web
bun install
bun dev
```

Open http://localhost:3000 → paste JSON → export PDF.

## What It Does

cvbruw converts a JSON resume into a PDF with a React-PDF template (`@react-pdf/renderer`). You control the data; the tool handles formatting so applicant tracking systems can read it.

## Features

- JSON → PDF in one CLI step, using React-PDF
- No template edits—just update the JSON
- Timeline or freeform sections for work, education, skills
- React-PDF renderer; no system Chromium needed
- Monorepo: web editor + core PDF generator
- Export/import resume JSON for backup and CLI hand-off.
- Zero runtime config—works out of the box

## AI Agents / MCP

cvbruw ships a [Model Context Protocol](https://modelcontextprotocol.io) server so agents can build resumes over the same JSON contract the editor uses: 18 stateless tools (editing, deterministic ATS check, job-keyword match, PDF export, share link), resources for the schema and authoring rules, and prompts for writing, reviewing and tailoring. Nothing is stored server-side — every call takes a resume document and returns the updated one.

- Docs: [docs/mcp.md](docs/mcp.md)
- Agent guide without MCP: [web/public/llms.txt](web/public/llms.txt), served at `/llms.txt`

Local (stdio), from the repo root (the `mcp` script runs `cd web && bun src/mcp/stdio.ts`):

```bash
bun run mcp
```

Remote (deployed app): `https://cvbrew.potaru.tech/mcp`. A project `.mcp.json` for Claude Code is checked in at the repo root; copy-paste samples for Claude Desktop, Cursor and VS Code are in [docs/mcp/](docs/mcp/), with setup in [docs/mcp.md](docs/mcp.md#connect).