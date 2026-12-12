/**
 * Regenerates web/public/schema.json from the zod contract.
 *
 *   cd web && bun run mcp:schema
 *
 * web/src/mcp/schema-document.test.ts fails when the checked-in file drifts,
 * so run this after changing web/src/mcp/schema.ts.
 */
import { writeFile } from "node:fs/promises";
import { fileURLToPath } from "node:url";
import { serializeSchemaDocument } from "../src/mcp/schema-document";

const target = fileURLToPath(new URL("../public/schema.json", import.meta.url));
await writeFile(target, serializeSchemaDocument(), "utf8");
console.log(`Wrote ${target}`);
