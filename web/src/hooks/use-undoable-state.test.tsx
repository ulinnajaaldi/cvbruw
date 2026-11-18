// @vitest-environment jsdom
import { act, renderHook } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { useUndoableState } from "./use-undoable-state";

afterEach(() => {
	vi.useRealTimers();
});

describe("useUndoableState", () => {
	it("returns the initial state", () => {
		const { result } = renderHook(() => useUndoableState({ n: 0 }));
		expect(result.current.state).toEqual({ n: 0 });
		expect(result.current.canUndo).toBe(false);
		expect(result.current.canRedo).toBe(false);
	});

	it("set updates state; undo returns the initial; redo returns the newer one", () => {
		const { result } = renderHook(() => useUndoableState({ n: 0 }));
		act(() => result.current.set({ n: 1 }));
		expect(result.current.state).toEqual({ n: 1 });
		expect(result.current.canUndo).toBe(true);
		act(() => result.current.undo());
		expect(result.current.state).toEqual({ n: 0 });
		expect(result.current.canRedo).toBe(true);
		act(() => result.current.redo());
		expect(result.current.state).toEqual({ n: 1 });
	});

	it("set with an updater function works", () => {
		const { result } = renderHook(() => useUndoableState({ n: 0 }));
		act(() => result.current.set((prev) => ({ n: prev.n + 5 })));
		expect(result.current.state).toEqual({ n: 5 });
		act(() => result.current.undo());
		expect(result.current.state).toEqual({ n: 0 });
	});

	it("after an undo, a new set clears redo", () => {
		const { result } = renderHook(() => useUndoableState({ n: 0 }));
		act(() => result.current.set({ n: 1 }));
		act(() => result.current.undo());
		expect(result.current.canRedo).toBe(true);
		act(() => result.current.set({ n: 2 }));
		expect(result.current.canRedo).toBe(false);
		expect(result.current.state).toEqual({ n: 2 });
	});

	it("reset clears history", () => {
		const { result } = renderHook(() => useUndoableState({ n: 0 }));
		act(() => result.current.set({ n: 1 }));
		act(() => result.current.set({ n: 2 }));
		expect(result.current.canUndo).toBe(true);
		act(() => result.current.reset({ n: 0 }));
		expect(result.current.state).toEqual({ n: 0 });
		expect(result.current.canUndo).toBe(false);
		expect(result.current.canRedo).toBe(false);
	});

	it("coalesces rapid sets into one undo step", () => {
		vi.useFakeTimers();
		vi.setSystemTime(0);
		const { result } = renderHook(() => useUndoableState({ n: 0 }));
		act(() => result.current.set({ n: 1 }));
		act(() => {
			vi.setSystemTime(100);
			result.current.set({ n: 2 });
		});
		// One coalesced step: undo returns the initial value.
		act(() => result.current.undo());
		expect(result.current.state).toEqual({ n: 0 });
		expect(result.current.canUndo).toBe(false);
		expect(result.current.canRedo).toBe(true);
	});

	it("a set after the coalescing window creates a second step", () => {
		vi.useFakeTimers();
		vi.setSystemTime(0);
		const { result } = renderHook(() => useUndoableState({ n: 0 }));
		act(() => result.current.set({ n: 1 }));
		act(() => {
			vi.setSystemTime(100);
			result.current.set({ n: 2 });
		});
		act(() => {
			vi.setSystemTime(500);
			result.current.set({ n: 3 });
		});
		act(() => result.current.undo());
		expect(result.current.state).toEqual({ n: 2 });
		act(() => result.current.undo());
		expect(result.current.state).toEqual({ n: 0 });
	});
});
