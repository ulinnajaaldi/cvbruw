/**
 * Static, agent-facing reference content served as MCP resources
 * (cvbruw://authoring-guide, cvbruw://ats-rules, cvbruw://app). Keep it
 * accurate: agents plan their edits from this text, and resume_ats_check
 * enforces the same rules.
 */

export const APP_META = {
	name: "cvbruw",
	description:
		"ATS-friendly resume generator. A resume is plain JSON; the web editor and the PDF template render it without changing your data.",
	editorPath: "/editor",
	importPath: "/import",
	mcpPath: "/mcp",
	llmsPath: "/llms.txt",
} as const;

export const PRIVACY_NOTE =
	"cvbruw is local-first: the web editor stores resumes in the browser (IndexedDB) and sends nothing to a server. The MCP endpoint is stateless - it validates, edits and renders the resume document you pass in each call, and stores nothing.";

/** Markdown: how to read and write the resume document well. */
export const AUTHORING_GUIDE = `# cvbruw resume authoring guide

A cvbruw resume is one JSON document: \`basics\` plus an ordered list of \`sections\`.
The PDF template renders exactly this data. There is no HTML, no theme, no column
layout - the single-column template is fixed and ATS-safe. Your job is content.

## Document shape

\`\`\`json
{
  "basics": {
    "name": "Jane Doe",
    "phone": "+1 555 010 2030",
    "email": "jane@example.com",
    "location": "Berlin, Germany",
    "title": "Senior Frontend Engineer",
    "summary": "2-3 sentences: role, years, strongest evidence.",
    "links": [{ "label": "github.com/janedoe", "url": "https://github.com/janedoe" }]
  },
  "sections": [
    {
      "id": "work",
      "title": "Work Experience",
      "type": "timeline",
      "enabled": true,
      "items": [
        {
          "organization": "Acme",
          "location": "Remote",
          "role": "Senior Frontend Engineer",
          "dateStart": "Jan 2023",
          "dateEnd": "Present",
          "highlights": ["One achievement per string, starting with a verb."]
        }
      ]
    },
    {
      "id": "skills",
      "title": "Skills",
      "type": "freeform",
      "enabled": true,
      "items": [{ "label": "Languages", "text": "TypeScript, Go, SQL" }]
    }
  ]
}
\`\`\`

- \`type\` is \`timeline\` (jobs, education - has organization/role/dates/highlights)
  or \`freeform\` (skills, awards, projects - has label/text pairs).
- \`enabled: false\` keeps a section's data but hides it from the preview and PDF.
- Section ids are stable slugs (\`work\`, \`education\`, \`skills\`); tools address sections by id.
- Item indexes are zero-based positions inside a section.

## Field rules

| field | rule |
| --- | --- |
| \`basics.name\` | Real full name. Required (ATS error when empty). |
| \`basics.email\` | One address, no labels. Required (ATS error when empty). |
| \`basics.phone\` | Include country code if the role is international. |
| \`basics.location\` | "City, Region/Country" or "Remote". |
| \`basics.title\` | Optional headline. Not printed in the PDF, used by the editor for naming. |
| \`basics.summary\` | 2-3 sentences, under 600 characters. No first person ("I"), no objective fluff. |
| \`basics.links\` | 1-4 links, label is the visible text (e.g. \`github.com/janedoe\`), url is the full URL. |
| \`dateStart\` / \`dateEnd\` | Human free text: \`"Jan 2023"\`, \`"2021"\`, \`"Present"\`. Both are required on a timeline item. |
| \`highlights\` | One achievement per string, ideally one line. Keep each under 240 characters. |

## ATS rules that matter most

1. **Standard section titles only**: Work Experience, Education, Skills, Projects,
   Awards, Certifications, Summary. Custom titles are allowed but some parsers
   ignore them.
2. **Every timeline entry proves impact** with the XYZ shape: accomplished [X]
   as measured by [Y] by doing [Z]. Numbers beat adjectives.
3. **Never invent** employers, dates, titles, metrics or technologies. If a number
   is unknown, ask the user or leave a visible placeholder like \`[add metric]\`.
4. **Be terse.** No paragraphs in bullets, no "responsible for" phrasing, no
   first-person pronouns, no soft skills lists.
5. **One page** under ~8 years of experience; two pages only if every line earns it.
6. **Include at least one visible section** and at least one bullet per entry, or
   the ATS check flags it.
7. **Keywords come from evidence.** Mirror the job description's exact terms only
   where the resume already supports them.

## Good / weak bullets

- Weak: "Responsible for improving the checkout page."
- Good: "Cut checkout p95 latency from 1.4s to 620ms by preloading cart data and
  removing three blocking requests."
- Weak: "Worked on a team of engineers."
- Good: "Led 4 engineers and shipped the new billing flow, unblocking €2.1M of
  annual invoicing."

## How to edit a resume

1. \`resume_get_outline\` - read the current structure cheaply.
2. \`resume_update_basics\` / \`resume_add_section\` / \`resume_add_item\` /
   \`resume_update_item\` - small, explicit edits (every tool returns the whole
   updated document).
3. \`resume_apply_operations\` - batch several edits in one atomic call.
4. \`resume_validate\` - normalize a document you received from elsewhere.
5. \`resume_ats_check\` - fix every \`error\`, then the important \`warning\`s.
6. \`resume_job_match\` - check keyword coverage against a job description.
7. \`resume_export_pdf\` - render the final PDF.
8. \`resume_share_link\` - give the user a link that opens the resume in the editor.
`;

/** Markdown: the deterministic checks the ATS tool runs. */
export const ATS_RULES = `# Deterministic ATS checks

These checks are offline and rule-based - no AI, no scoring. \`resume_ats_check\`
returns the same list the web editor shows before export.

## Errors (fix before export)

- Empty \`basics.name\` - add the candidate's full name.
- Empty \`basics.email\` - add one email address.
- No sections at all - add at least one section.
- Every section hidden (\`enabled: false\`) - the PDF would only show the header.

## Warnings

- Empty phone number.
- Empty summary.
- Summary longer than 600 characters.
- Malformed email address (no \`name@domain.tld\` shape).
- A visible section has no entries.
- Two visible sections share the same title.
- A timeline entry is missing organization, role, or one of the dates.
- A timeline entry has no non-empty bullet.
- A bullet is longer than 240 characters (aim for one printed line).

## Info

- Empty location.
- A visible section uses a non-standard title (custom headers are less reliably
  recognized by parsers).

## Standard section titles

work experience, experience, education, education & training, skills, projects,
awards, certifications, summary, other.
`;

export const SAMPLE_SECTION_IDS = ["work", "education", "skills"] as const;
