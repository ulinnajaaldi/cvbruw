import { describe, expect, it } from "vitest";
import { HistoryStack } from "./history";

describe("HistoryStack", () => {
	it("push then undo returns the previous value; redo returns the newer one", () => {
		const stack = new HistoryStack<number>();
		stack.push(0, 0);
		stack.push(1, 1000);
		expect(stack.undo(2)).toBe(1);
		expect(stack.canUndo).toBe(true);
		expect(stack.undo(1)).toBe(0);
		expect(stack.undo(0)).toBeNull();
		expect(stack.canUndo).toBe(false);
		expect(stack.canRedo).toBe(true);
		expect(stack.redo(0)).toBe(1);
		expect(stack.redo(1)).toBe(2);
		expect(stack.redo(2)).toBeNull();
	});

	it("a new push after an undo clears the redo stack", () => {
		const stack = new HistoryStack<number>();
		stack.push(0, 0);
		stack.push(1, 1000);
		stack.undo(1);
		expect(stack.canRedo).toBe(true);
		stack.push(2, 2000);
		expect(stack.canRedo).toBe(false);
	});

	it("limit drops the oldest entry", () => {
		const stack = new HistoryStack<number>({ limit: 2 });
		stack.push(0, 0);
		stack.push(1, 1000);
		stack.push(2, 2000);
		// past holds [1, 2]; 0 was evicted
		expect(stack.undo(3)).toBe(2);
		expect(stack.undo(2)).toBe(1);
		expect(stack.undo(1)).toBeNull();
	});

	it("coalesces pushes within the window", () => {
		const stack = new HistoryStack<number>({ coalesceMs: 400 });
		stack.push(0, 0);
		stack.push(0, 100);
		stack.push(0, 200);
		expect(stack.size).toBe(1);
		expect(stack.undo(1)).toBe(0);
		expect(stack.undo(0)).toBeNull();
	});

	it("a push after the coalescing window creates a second step", () => {
		const stack = new HistoryStack<number>({ coalesceMs: 400 });
		stack.push(0, 0);
		stack.push(0, 100);
		stack.push(0, 200);
		stack.push(1, 1000);
		expect(stack.size).toBe(2);
		expect(stack.undo(2)).toBe(1);
		expect(stack.undo(1)).toBe(0);
		expect(stack.undo(0)).toBeNull();
	});

	it("reset clears both stacks", () => {
		const stack = new HistoryStack<number>();
		stack.push(0, 0);
		stack.push(1, 1000);
		stack.undo(1);
		expect(stack.canUndo).toBe(true);
		expect(stack.canRedo).toBe(true);
		stack.reset();
		expect(stack.canUndo).toBe(false);
		expect(stack.canRedo).toBe(false);
		expect(stack.size).toBe(0);
	});

	it("size tracks the past count", () => {
		const stack = new HistoryStack<number>();
		expect(stack.size).toBe(0);
		stack.push(0, 0);
		expect(stack.size).toBe(1);
		stack.push(1, 1000);
		expect(stack.size).toBe(2);
		stack.undo(2);
		expect(stack.size).toBe(1);
	});
});
