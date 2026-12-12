/**
 * Session-scoped freeze store shared by the composer freeze button (the
 * control) and the steering dock (the banner/disabled states).
 *
 * The queue is fully decoupled from freezing: freezing only stops the agent
 * from consuming the queue (the detached entries are preserved here so the
 * driver finds no pending work and stops). While frozen the entries stay
 * fully editable — text, order and the planned insertion tier (now/next/
 * later) can all change; resume re-submits the queue honoring those tiers.
 *
 * State is keyed by session id so freezing one session never leaks into
 * another: each session holds its own `frozen` flag and detached queue, and
 * mutating one session's queue only re-renders that session's consumers
 * (`useSyncExternalStore` bails on unchanged references for the others).
 */
/** Insertion tier planned for one detached queued message. */
export type FrozenTier = 'queue' | 'safe_point' | 'force';
/** One detached queued message with its planned insertion tier. */
export interface FrozenEntry {
    text: string;
    tier: FrozenTier;
    /** The queue id this message was detached from. Present while the removal
     *  receipt is ambiguous, so the host can be asked what became of it. */
    queueId?: string;
    /** Set between "removal requested" and "host confirmed removed". */
    removalPending?: true;
}
export interface FreezeState {
    frozen: boolean;
    /** Detached queued messages in FIFO order, each with a planned tier. */
    pending: readonly FrozenEntry[];
}
/** Minimal snapshot store (no runtime dependency, stable identity per mount). */
export declare const freezeStore: {
    /** Snapshot for one session; reference-stable until that session changes. */
    getSnapshot(sessionId: string): FreezeState;
    subscribe(listener: () => void): () => void;
    /** Replace one session's state; unset sessions fall back to EMPTY. */
    set(sessionId: string, next: FreezeState): void;
};
/** Reset all sessions (for tests). */
export declare function resetFreezeStore(): void;
/** Append one queued message while frozen (new input lands in the detached queue). */
export declare function pushPending(sessionId: string, text: string, tier?: FrozenTier): void;
/** Edit one detached queued message's text in place. */
export declare function updatePendingAt(sessionId: string, index: number, text: string): void;
/** Change one detached queued message's planned insertion tier. */
export declare function setTierAt(sessionId: string, index: number, tier: FrozenTier): void;
/** Remove one detached queued message. */
export declare function removePendingAt(sessionId: string, index: number): void;
/** Move one detached queued message to a new position (reorder while frozen). */
export declare function movePending(sessionId: string, from: number, to: number): void;
//# sourceMappingURL=freeze-store.d.ts.map