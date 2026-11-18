import { useCallback, useRef, useState } from "react";
import { type HistoryOptions, HistoryStack } from "#/lib/history";

export interface UndoableState<T> {
	state: T;
	set: (next: T | ((prev: T) => T)) => void;
	undo: () => void;
	redo: () => void;
	reset: (next: T) => void;
	canUndo: boolean;
	canRedo: boolean;
}

export function useUndoableState<T>(
	initial: T,
	options?: HistoryOptions,
): UndoableState<T> {
	const [state, setState] = useState<T>(initial);
	const stateRef = useRef<T>(initial);
	const stackRef = useRef<HistoryStack<T>>(new HistoryStack<T>(options));

	const set = useCallback((next: T | ((prev: T) => T)) => {
		const previous = stateRef.current;
		const nextValue =
			typeof next === "function" ? (next as (prev: T) => T)(previous) : next;
		if (Object.is(nextValue, previous)) return;
		stackRef.current.push(previous, Date.now());
		stateRef.current = nextValue;
		setState(nextValue);
	}, []);

	const undo = useCallback(() => {
		const current = stateRef.current;
		const previous = stackRef.current.undo(current);
		if (previous === null) return;
		stateRef.current = previous;
		setState(previous);
	}, []);

	const redo = useCallback(() => {
		const current = stateRef.current;
		const next = stackRef.current.redo(current);
		if (next === null) return;
		stateRef.current = next;
		setState(next);
	}, []);

	const reset = useCallback((next: T) => {
		stackRef.current.reset();
		stateRef.current = next;
		setState(next);
	}, []);

	return {
		state,
		set,
		undo,
		redo,
		reset,
		canUndo: stackRef.current.canUndo,
		canRedo: stackRef.current.canRedo,
	};
}
