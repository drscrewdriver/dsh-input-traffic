import type { PropsLocale, PropsRuntime } from '@deepseek-ai/dsh-client-ui-slots';
/**
 * Drop the hide rule (entry option `officialDockFallback`): the official dock
 * then stays available whenever this plugin's dock does not mount.
 */
export declare function showOfficialQueueDock(): void;
/** One mutation accepted by the conversation queue verb. */
export type SteerQueueAction = {
    kind: 'edit';
    content: readonly {
        type: 'text';
        text: string;
    }[];
} | {
    kind: 'remove';
} | {
    kind: 'steer';
};
/** Queue operations injected by the session-scoped registration. */
export interface SteerQueueDockInjected {
    /** Authoritative host read for an ambiguous removal (absent on hosts with no
     *  remote session face — an ambiguous removal then stays pending). */
    readQueueRow?: (itemId: string) => Promise<'queued' | 'removed' | 'claimed'>;
    updateQueue: (itemId: string, action: SteerQueueAction) => Promise<void>;
    /** Cancel the current turn while preserving the pending queue. */
    cancel: () => Promise<void>;
    /** Re-send one plain-text message as a queued follow-up (the revoke path). */
    send: (text: string) => Promise<void>;
    /** Steer one plain-text message into the session's next step (resume's safe_point tier). */
    sendSteer?: (text: string) => Promise<void>;
    /** Back-fill the composer draft (the pull-back-to-composer edit path). */
    setDraft: (text: string) => void;
    notify: (level: 'info' | 'error', text: string) => void;
    /** Owning session id (for the dsh-session-guard bridge RPC). */
    sessionId?: string;
    /** Raise/clear the composer block for the owning session (freeze keeps the
     *  composer inert so Enter cannot leak into the conversation; absent on the
     *  dock entry, only the freeze button injects it). */
    setComposerBlock?: (reason: string | undefined) => void;
}
/** Full props of a dock entry: InputZone owner share + session standard kit + global seat + the locale seat. */
export type SteerQueueDockProps = PropsRuntime<'conversation.input.dock'> & SteerQueueDockInjected & PropsLocale<'steer'>;
/** The planning tier of one queued row. */
export type SteerTier = 'now' | 'next' | 'later';
/**
 * Resolve the action sequence for one planning button press. Pure so the
 * button wiring and its tests share one truth.
 * @param tier - the pressed planning tier.
 * @returns the queue mutation (red re-uses a steer-shaped action for the
 * yellow branch; the red branch performs cancel + remove + resend instead).
 */
export declare function planActionFor(tier: SteerTier): {
    action: SteerQueueAction;
    interruptFirst: boolean;
};
/**
 * Project the tier badge of one inbox row from its placement. Pure so the
 * row rendering and its tests share one truth.
 * @param placement - the inbox projection placement.
 * @returns the tier badge, or null for non-visible context rows.
 */
export declare function badgeFor(placement: 'queued' | 'steering' | 'context'): SteerTier | null;
/**
 * Whether one `next-step` inbox row is a steer the person typed, rather than
 * context some producer injected into the same band.
 *
 * The host merges two different things into `next-step`:
 * - a human steer — `source.kind === 'user'` (the web controller stamps it with
 *   an `rpcId`), the yellow tier this dock exists to plan;
 * - model-facing context pushed by a service or plugin with its own
 *   `source.kind` — the host's own `user-approval` / `policy` / `time-context`
 *   notices, and third-party notes such as perm-gate's block opinion.
 *
 * Only the first is an input the person still owns. Drawing the second as a
 * planned message put host notices (“The approval policy changed…”) into the
 * waiting area with edit / reorder / resend affordances that cannot work on
 * them, and competed with the user's own queue for attention.
 *
 * Lenient on purpose: a row with no `source` at all (local fixtures, older
 * hosts) stays visible, so nothing legitimately queued can disappear.
 * @param row - one `next-step` inbox row.
 * @returns true when the row is a human steer.
 */
export declare function isHumanSteer(row: {
    readonly source?: {
        readonly kind?: string;
    };
}): boolean;
/**
 * Auto-grow one edit textarea to its content. The CSS max-height caps the
 * growth; beyond it the textarea scrolls internally. Height is reset first so
 * shrink (deleting lines) also tracks the content.
 * @param el - the textarea to resize in place.
 */
export declare function resizeEditor(el: HTMLTextAreaElement): void;
/**
 * Concatenate a queued row's text blocks; null when the row carries anything
 * non-text (attachments) or no content — mirrors the host queue dock's own
 * helper (ui-conversation client.js `textOf`). Wire rows do NOT carry a
 * `.text` field; the text lives in `content` blocks.
 */
export declare function textOf(content: readonly {
    readonly type: string;
    readonly text?: string;
}[] | undefined): string | null;
/**
 * Whether one inbox row is already painted in the conversation body as the
 * host's own submission echo.
 *
 * The host merges one message into two renderers: the chat view paints every
 * local submission echo whose placement is not `queued`, while this dock reads
 * the `inbox` projection. During the window between a submission and its
 * observation, a `transcript`/`steering` echo and its inbox row describe the
 * same message, and listing both made a rewind + resend look sent and queued at
 * once (issue #9). The official `QueueDock` resolves this the same way, by
 * `source.rpcId`.
 *
 * `queued` echoes are deliberately NOT matched: the dock is their only home,
 * and the host admits that row into `next-turn` before retiring the echo.
 * @param row - one inbox row from either band.
 * @param echoed - requestIds of the echoes the conversation body is painting.
 * @returns true when the conversation body owns this message, so the dock must
 * not draw it a second time.
 */
export declare function isEchoedInChat(row: {
    readonly source?: {
        readonly kind?: string;
        readonly rpcId?: string;
    };
}, echoed: {
    has(id: string): boolean;
}): boolean;
/**
 * Queue strip with three-tier planning: one item renders directly; multiple
 * items default to a collapsible count header; an empty queue renders nothing.
 */
export declare function SteerQueueDock({ sessionId, useSession, useProjection, input, updateQueue, readQueueRow, cancel, send, setDraft, setComposerBlock, notify, t }: SteerQueueDockProps): import("react").JSX.Element | null;
//# sourceMappingURL=steer-queue-dock.d.ts.map