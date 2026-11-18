import { describe, expect, it } from "vitest";
import { uniqueCopyName } from "./resume-names";

describe("uniqueCopyName", () => {
	it("returns 'Foo (copy)' for 'Foo' with empty existing names", () => {
		expect(uniqueCopyName("Foo", [])).toBe("Foo (copy)");
	});

	it("returns 'Foo (copy 2)' when 'Foo (copy)' exists", () => {
		expect(uniqueCopyName("Foo", ["Foo (copy)"])).toBe("Foo (copy 2)");
	});

	it("handles case-insensitive comparison", () => {
		expect(uniqueCopyName("Foo", ["foo (copy)", "FOO (COPY 2)"])).toBe(
			"Foo (copy 3)",
		);
	});

	it("returns 'Untitled (copy)' for whitespace-only input", () => {
		expect(uniqueCopyName("  ", [])).toBe("Untitled (copy)");
	});

	it("returns 'Foo (copy)' when unrelated name exists", () => {
		expect(uniqueCopyName("Foo", ["Bar"])).toBe("Foo (copy)");
	});

	it("handles multiple existing copies", () => {
		expect(
			uniqueCopyName("Test", ["Test (copy)", "Test (copy 2)", "Test (copy 3)"]),
		).toBe("Test (copy 4)");
	});

	it("trims existing names before comparison", () => {
		expect(uniqueCopyName("Foo", ["  Foo (copy)  "])).toBe("Foo (copy 2)");
	});
});
