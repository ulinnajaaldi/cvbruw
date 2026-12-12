import { readFile } from "node:fs/promises";
import { fileURLToPath } from "node:url";
import { describe, expect, it } from "vitest";
import { serializeSchemaDocument } from "./schema-document";

describe("published schema", () => {
	it("web/public/schema.json matches the zod contract", async () => {
		const target = fileURLToPath(
			new URL("../../public/schema.json", import.meta.url),
		);
		const onDisk = await readFile(target, "utf8");
		expect(onDisk).toBe(serializeSchemaDocument());
	});

	it("describes the resume document shape", async () => {
		const target = fileURLToPath(
			new URL("../../public/schema.json", import.meta.url),
		);
		const document = JSON.parse(await readFile(target, "utf8")) as {
			title: string;
			properties: Record<string, unknown>;
		};
		expect(document.title).toBe("cvbruw resume");
		expect(Object.keys(document.properties)).toEqual(
			expect.arrayContaining(["basics", "sections"]),
		);
	});
});
