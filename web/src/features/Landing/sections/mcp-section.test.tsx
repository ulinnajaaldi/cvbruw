// @vitest-environment jsdom
import {
	cleanup,
	fireEvent,
	render,
	screen,
	waitFor,
} from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import McpSection from "./mcp-section";

const addToast = vi.fn();

vi.mock("#/components/ui/toast", () => ({
	toastManager: { add: (...args: unknown[]) => addToast(...args) },
}));

afterEach(() => {
	cleanup();
	vi.clearAllMocks();
});

beforeEach(() => {
	Object.defineProperty(navigator, "clipboard", {
		configurable: true,
		value: { writeText: vi.fn().mockResolvedValue(undefined) },
	});
});

describe("McpSection", () => {
	it("explains the server and shows both ways to connect", () => {
		render(<McpSection />);

		expect(
			screen.getByRole("heading", {
				name: /let your own agent write the resume/i,
			}),
		).toBeTruthy();
		expect(screen.getByTitle(`${window.location.origin}/mcp`)).toBeTruthy();
		expect(screen.getByText(/bun run mcp/, { selector: "code" })).toBeTruthy();
		expect(screen.getByText(/client config/i)).toBeTruthy();
	});

	it("copies the remote endpoint and confirms with a toast", async () => {
		render(<McpSection />);
		const writeText = navigator.clipboard.writeText as ReturnType<typeof vi.fn>;

		fireEvent.click(
			screen.getByRole("button", { name: /copy mcp endpoint url/i }),
		);

		await waitFor(() => {
			expect(writeText).toHaveBeenCalledWith(`${window.location.origin}/mcp`);
			expect(addToast).toHaveBeenCalledWith(
				expect.objectContaining({ type: "success", title: "Endpoint copied" }),
			);
		});
		expect(
			screen.getByRole("button", { name: /copy mcp endpoint url/i })
				.textContent,
		).toContain("Copied");
	});

	it("tells the user to copy manually when the clipboard is unavailable", async () => {
		Object.defineProperty(navigator, "clipboard", {
			configurable: true,
			value: { writeText: vi.fn().mockRejectedValue(new Error("denied")) },
		});
		render(<McpSection />);

		fireEvent.click(
			screen.getByRole("button", { name: /copy local mcp command/i }),
		);

		await waitFor(() => {
			expect(addToast).toHaveBeenCalledWith(
				expect.objectContaining({ type: "error", title: "Could not copy" }),
			);
		});
	});
});
