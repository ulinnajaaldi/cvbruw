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