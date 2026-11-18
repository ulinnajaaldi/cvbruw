export interface HistoryOptions {
	/** Maximum number of undo steps. Default 50. */
	limit?: number;
	/** Changes within this window are coalesced into one undo step. Default 400 ms. */
	coalesceMs?: number;
}

export class HistoryStack<T> {
	#limit: number;
	#coalesceMs: number;
	#past: T[] = [];
	#future: T[] = [];
	#lastPushAt: number | null = null;

	constructor(options?: HistoryOptions) {
		this.#limit = options?.limit ?? 50;
		this.#coalesceMs = options?.coalesceMs ?? 400;
	}

	push(previous: T, now: number): void {
		if (
			this.#lastPushAt !== null &&
			now - this.#lastPushAt < this.#coalesceMs
		) {
			// Coalesced: do not add another past entry.
		} else {
			this.#past.push(previous);
			while (this.#past.length > this.#limit) {
				this.#past.shift();
			}
		}
		this.#future = [];
		this.#lastPushAt = now;
	}

	undo(current: T): T | null {
		const previous = this.#past.pop();
		if (previous === undefined) return null;
		this.#future.push(current);
		this.#lastPushAt = null;
		return previous;
	}

	redo(current: T): T | null {
		const next = this.#future.pop();
		if (next === undefined) return null;
		this.#past.push(current);
		while (this.#past.length > this.#limit) {
			this.#past.shift();
		}
		this.#lastPushAt = null;
		return next;
	}

	reset(): void {
		this.#past = [];
		this.#future = [];
		this.#lastPushAt = null;
	}

	get canUndo(): boolean {
		return this.#past.length > 0;
	}

	get canRedo(): boolean {
		return this.#future.length > 0;
	}

	get size(): number {
		return this.#past.length;
	}
}
