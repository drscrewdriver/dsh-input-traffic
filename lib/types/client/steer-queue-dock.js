import { jsx as _jsx, jsxs as _jsxs, Fragment as _Fragment } from "react/jsx-runtime";
/**
 * Three-tier steering queue dock: the shadowing replacement for the official
 * `conversation.input.dock` entry (same cell id `queue`, priority -1, so the
 * lower priority wins and the official QueueDock never renders while this
 * plugin is mounted).
 *
 * Every queued row carries three planning buttons:
 * - green (later, the default state): the row already queues for the next
 *   turn —plain Enter keeps feeding rows here; pressing green on a row that
 *   was already steered (yellow) revokes the insertion and pulls it back to
 *   later (the yellow flow is reversible);
 * - yellow (next): strict-steer the row into the running turn, consumed at
 *   the next step boundary (after the current action finishes);
 * - red (now): interrupt the running turn and make that single row the next
 *   input. Every other pending row leaves the queue first and comes back
 *   afterwards in its original order as a plain queued (green) row — the
 *   re-sent target is then the only pending row, hence the one the woken
 *   driver claims. A cancelled turn has no next step left for a yellow row to
 *   steer into, so falling back to green is the correct outcome. Every touched
 *   row must be pure text: the re-send path only carries text (a durable file
 *   reference has no way back into `prompt`).
 *
 * The toolbar also exposes a queue-level "cancel and clear" that stops the
 * current run and removes every queued row, plus a session-level
 * freeze/resume toggle for the peak-hour scenario: freeze stops the current
 * run while preserving the queue (keepInbox), resume re-arms the driver by
 * re-sending the first queued row so the preserved work continues.
 */
import { useEffect, useId, useMemo, useRef, useState, useSyncExternalStore } from 'react';
import { IconCheckOutlineMedium, IconChevronDownOutlineMedium, IconChevronUpOutlineMedium, IconCloseOutlineMedium, IconEditOutlineMedium, IconQueueOutlineMedium, IconTrashOutlineMedium, Tooltip, } from '@deepseek-ai/dsh-client-ui-primitives';
import { freezeStore, pushPending, setTierAt, updatePendingAt, removePendingAt, movePending } from "./freeze-store.js";
import { isQueueTransactionActive, isQueueTransactionCode, rebuildQueue as rebuildRecoverably, resendRow, runQueueTransaction, } from "./queue-transactions.js";
import css from './steer-queue-dock.module.css';
/**
 * Suppress the OFFICIAL queue dock entirely: our shadowing entry owns the
 * `queue` cell, so the official dock is only ever mounted as a crash fallback
 * — and its per-row 插话发送 duplicates our yellow tier.
 *
 * Two rules, deliberately:
 *  1. `[data-queue-dock]` — the host's own attribute on the dock's root
 *     (`QueueDock.tsx`: `jsx('div', { className: css.dock, 'data-queue-dock': '' })`).
 *     Hash-free and locale-free, so it survives a host rebuild. This is the rule
 *     that has to work.
 *  2. `[class*="_7yHdaG_dock"]` — the old css-module hash. Kept only for hosts
 *     that predate the attribute; on the current build it matches nothing
 *     (measured: 0 occurrences of `_7yHdaG` in the 0.2.2-rc.3 `app.asar`, which
 *     rehashed the module to `F07MqG`). That is exactly the defect issue #5
 *     reported — the single-rule version was dead on arrival here, so the
 *     official dock was never hidden and its per-row steer duplicated ours.
 *
 * Class-based matching stays narrow on purpose: `[class*="_dock"]` alone would
 * also catch `GRgSLq_dock` / `Gc24Bq_dock` / `n75qPq_dock` (other host docks).
 * The aria-label net the old comment promised is NOT usable — the official steer
 * button and our own yellow tier render the same 插话发送 label, so an attribute
 * rule on it would hide our own button too.
 */
const HIDE_OFFICIAL_QUEUE_CSS = '[data-queue-dock]{display:none!important}'
    + '[class*="_7yHdaG_dock"]{display:none!important}';
const HIDE_OFFICIAL_QUEUE_SELECTOR = 'style[data-plugin-css="dsh-input-traffic/hide-official-steer"]';
if (typeof document !== 'undefined' && document.querySelector(HIDE_OFFICIAL_QUEUE_SELECTOR) === null) {
    const tag = document.createElement('style');
    tag.dataset.plugin = 'dsh-input-traffic';
    tag.dataset.pluginCss = 'dsh-input-traffic/hide-official-steer';
    tag.textContent = HIDE_OFFICIAL_QUEUE_CSS;
    document.head.appendChild(tag);
}
/**
 * Drop the hide rule (entry option `officialDockFallback`): the official dock
 * then stays available whenever this plugin's dock does not mount.
 */
export function showOfficialQueueDock() {
    if (typeof document !== 'undefined')
        document.querySelector(HIDE_OFFICIAL_QUEUE_SELECTOR)?.remove();
}
/** Busy marker for a whole-queue rebuild (reorder); locks every row action. */
const REORDER_MARK = '__reorder__';
/**
 * localStorage key for the MANUAL collapse state. Deliberately versioned v2:
 * v1 was also written by an auto-collapse (empty-queue) path, so a stored v1
 * value is not necessarily a user decision and must not shadow the new
 * expanded-by-default layout.
 */
const COLLAPSE_KEY = 'dsh-input-traffic:collapsed:v2';
/**
 * Resolve the action sequence for one planning button press. Pure so the
 * button wiring and its tests share one truth.
 * @param tier - the pressed planning tier.
 * @returns the queue mutation (red re-uses a steer-shaped action for the
 * yellow branch; the red branch performs cancel + remove + resend instead).
 */
export function planActionFor(tier) {
    if (tier === 'later')
        return { action: { kind: 'steer' }, interruptFirst: false };
    // Yellow steers only; red cancels the running turn first, then steers.
    return { action: { kind: 'steer' }, interruptFirst: tier === 'now' };
}
/**
 * Project the tier badge of one inbox row from its placement. Pure so the
 * row rendering and its tests share one truth.
 * @param placement - the inbox projection placement.
 * @returns the tier badge, or null for non-visible context rows.
 */
export function badgeFor(placement) {
    if (placement === 'steering')
        return 'next';
    if (placement === 'queued')
        return 'later';
    return null;
}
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
export function isHumanSteer(row) {
    const kind = row.source?.kind;
    return kind === undefined || kind === 'user';
}
/**
 * Auto-grow one edit textarea to its content. The CSS max-height caps the
 * growth; beyond it the textarea scrolls internally. Height is reset first so
 * shrink (deleting lines) also tracks the content.
 * @param el - the textarea to resize in place.
 */
export function resizeEditor(el) {
    el.style.height = 'auto';
    el.style.height = `${el.scrollHeight}px`;
}
/**
 * Concatenate a queued row's text blocks; null when the row carries anything
 * non-text (attachments) or no content — mirrors the host queue dock's own
 * helper (ui-conversation client.js `textOf`). Wire rows do NOT carry a
 * `.text` field; the text lives in `content` blocks.
 */
export function textOf(content) {
    if (content === undefined || content.length === 0)
        return null;
    if (!content.every(block => block.type === 'text'))
        return null;
    const joined = content.map(block => block.text ?? '').join('');
    return joined === '' ? null : joined;
}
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
export function isEchoedInChat(row, echoed) {
    const source = row.source;
    if (source?.kind !== 'user' || source.rpcId === undefined)
        return false;
    return echoed.has(source.rpcId);
}
/** Stable empty echo list: hosts without `pendingSubmissions` must not churn a memo. */
const NO_ECHOES = [];
/**
 * Queue strip with three-tier planning: one item renders directly; multiple
 * items default to a collapsible count header; an empty queue renders nothing.
 */
export function SteerQueueDock({ sessionId, useSession, useProjection, input, updateQueue, readQueueRow, cancel, send, setDraft, setComposerBlock, notify, t }) {
    // The queue-mutation kernel works against this face; `sid` keys its state.
    const port = { updateQueue, readQueueRow, cancel, send, setComposerBlock };
    // Queue rows live in the session's `inbox` PROJECTION (0.1.7+): `next-turn`
    // is the plain queue (green tier), `next-step` the steered band (yellow).
    // The session store never carried a `queue` field on released hosts.
    const inbox = useProjection('inbox');
    // Echoes the conversation body may already paint; absent on the host lines
    // that served this snapshot from the retired runtime package. `queued`
    // echoes are skipped: this dock is their only home.
    const submissionEchoes = useSession(s => s.pendingSubmissions) ?? NO_ECHOES;
    const echoedInChat = useMemo(() => {
        const echoed = new Set();
        for (const echo of submissionEchoes)
            if (echo.placement !== 'queued')
                echoed.add(echo.requestId);
        return echoed;
    }, [submissionEchoes]);
    // Wire rows carry no `.text`; derive it from the content blocks, falling
    // back to a declared text for fixture/local rows.
    const queue = useMemo(() => (inbox?.['next-turn'] ?? []).filter(row => !isEchoedInChat(row, echoedInChat)).map(row => ({ ...row, text: textOf(row.content) ?? row.text ?? null })), [inbox, echoedInChat]);
    // `next-step` mixes human steering with injected context (host notices,
    // third-party block opinions); only the human rows belong in the yellow band.
    const steering = useMemo(() => (inbox?.['next-step'] ?? []).filter(row => isHumanSteer(row) && !isEchoedInChat(row, echoedInChat)).map(row => ({ ...row, text: textOf(row.content) ?? row.text ?? null })), [inbox, echoedInChat]);
    const running = useSession(s => s.running);
    // Parity with the official dock: a continuable subagent context still owns
    // a mutable queue; requiring strict null kept the whole action row hidden
    // whenever a subagent address was attached.
    const queueMutable = useSession(s => s.subagent === null || s.subagent.address.mode === 'continuable');
    const [editing, setEditing] = useState(null);
    const [busy, setBusy] = useState(null);
    const [clearing, setClearing] = useState(false);
    // Two-step clear confirmation: the first click arms the prompt, the second
    // executes; arming auto-reverts after a few seconds (no native confirm).
    const [confirmClear, setConfirmClear] = useState(false);
    const confirmTimer = useRef(null);
    // Drag-and-drop reorder source index and the current drop-target row.
    const dragIndex = useRef(null);
    const [dragOver, setDragOver] = useState(null);
    // Collapse state persists across mounts, expanded by default: a multi-row
    // queue must never hide itself (the information is the point of the dock).
    // Only a manual toggle ever writes this key.
    const [collapsed, setCollapsed] = useState(() => {
        try {
            const v = localStorage.getItem(COLLAPSE_KEY);
            return v === null ? false : v === '1';
        }
        catch {
            return false;
        }
    });
    // Session-level freeze lives in the composer-right control; the dock reads
    // the shared store for the banner and inert states. While frozen the
    // detached queue is rendered here (read-only) so the waiting area stays
    // visible — freezing only pauses the running behavior, it must not hide
    // the queued messages.
    const { frozen, pending: frozenPending } = useSyncExternalStore(freezeStore.subscribe, () => freezeStore.getSnapshot(sessionId ?? ''));
    const sid = sessionId ?? '';
    const listId = useId();
    // The edit textarea; grown to its content on entry and on every input.
    const editorRef = useRef(null);
    // Draft for the frozen-queue enqueue row (issue #8). Component-local on
    // purpose: it is only ever committed by `appendFrozen`, which writes into the
    // shared freeze store.
    const [frozenDraft, setFrozenDraft] = useState('');
    useEffect(() => {
        // No auto-collapse when the queue drains: the collapse state belongs to
        // the user alone. The old effect made every drained queue write `true`
        // back, so the next multi-row admission re-collapsed against the user.
        // Frozen-row edits use a `frozen:` id that never exists in the dsh queue;
        // skip the stale-check for them so the detached queue stays editable.
        if (editing !== null && !editing.id.startsWith('frozen:') && (!queueMutable || !queue.some(row => row.id === editing.id)))
            setEditing(null);
    }, [editing, queue, queueMutable]);
    // Persist the manual collapse state (the only writer of COLLAPSE_KEY) and
    // clear the confirm timer on unmount. The `collapseTouched` latch keeps the
    // first render from materializing a value: an untouched dock stores
    // nothing, so the default layout stays a default rather than a decision.
    const collapseTouched = useRef(false);
    useEffect(() => {
        if (!collapseTouched.current)
            return;
        try {
            localStorage.setItem(COLLAPSE_KEY, collapsed ? '1' : '0');
        }
        catch {
            /* storage unavailable: in-memory only */
        }
    }, [collapsed]);
    useEffect(() => () => {
        if (confirmTimer.current !== null)
            clearTimeout(confirmTimer.current);
    }, []);
    // Grow the editor to its full content when a row enters edit mode.
    const editingId = editing?.id;
    useEffect(() => {
        if (editingId === undefined)
            return;
        const el = editorRef.current;
        if (el !== null)
            resizeEditor(el);
    }, [editingId]);
    // The dock stays mounted while the agent runs (the freeze entry must be
    // reachable before any message queues), while any row is pending, and while
    // the session is frozen (the detached queue stays visible).
    if (queue.length === 0 && steering.length === 0 && !running && !frozen)
        return null;
    const interactionActive = queueMutable && (editing !== null || busy !== null || clearing);
    const expanded = !collapsed || interactionActive;
    const listVisible = queue.length === 1 || expanded;
    const planDisabled = !queueMutable || !running || frozen;
    const nothingPending = queue.length === 0 && steering.length === 0;
    // Reordering rebuilds the queue by re-sending texts; non-text rows cannot
    // be re-sent, so sorting is disabled while any such row is queued.
    const reorderUnsupported = queue.some(row => row.text === null);
    // The red tier works the same way — every displaced row is re-sent — and the
    // target has to be text itself, so one non-text row anywhere in the pending
    // set disables the whole action.
    const interruptUnsupported = reorderUnsupported || steering.some(row => row.text === null);
    const applyAction = async (itemId, action, failure) => {
        setBusy(itemId);
        try {
            await runQueueTransaction(sid, () => updateQueue(itemId, action));
            return true;
        }
        catch {
            notify('error', failure);
            return false;
        }
        finally {
            setBusy(current => current === itemId ? null : current);
        }
    };
    const saveEdit = async () => {
        if (editing === null || typeof editing.text !== 'string' || editing.text.trim() === '')
            return;
        const itemId = editing.id;
        const text = editing.text;
        setBusy(itemId);
        try {
            await runQueueTransaction(sid, () => updateQueue(itemId, { kind: 'edit', content: [{ type: 'text', text }] }));
            setEditing(null);
        }
        catch {
            // The edit failed (the agent may have claimed the row mid-edit): fall
            // back to the composer so the edited content is never lost. Only when
            // the composer is free — an occupied draft must not be overwritten.
            if (input.draft.trim() === '') {
                setDraft(text);
                setEditing(null);
                notify('error', t('queue.editFailed.pulledBack'));
            }
            else {
                notify('error', t('queue.editFailed'));
            }
        }
        finally {
            setBusy(current => current === itemId ? null : current);
        }
    };
    /**
     * Interrupt the running turn and make ONE row the next input; every other
     * pending row falls back to a plain queued (green) row in its original
     * order.
     *
     * The host only ever wakes a turn through `followup`, which appends to the
     * TAIL of next-turn, and the woken driver claims the HEAD. So "submit this
     * row now" has to be built as: interrupt first (the aborted driver parks the
     * queue and claims nothing while it quiesces), take every other row out,
     * re-send this one — it is then the only pending row, hence the head — and
     * finally put the others back in order.
     * @param row - the row to submit, already known to carry pure text.
     */
    const interruptRow = async (row) => {
        setBusy(row.id);
        try {
            // Steered (yellow) rows come back last, matching the dock's visual order.
            const rows = [...queue, ...steering];
            const next = [row, ...rows.filter(candidate => candidate.id !== row.id)];
            // Interrupt first, then rebuild in the target order: the kernel preserves
            // every text before its removal, so a claimed row or a lost receipt can
            // never swallow the rest of the user's queue.
            await rebuildRecoverably(sid, rows, next, port, true);
        }
        catch {
            notify('error', t('steer.nowFailed'));
        }
        finally {
            setBusy(current => current === row.id ? null : current);
        }
    };
    const steerRow = async (row, tier) => {
        if (tier === 'now') {
            // The button is disabled for these rows; this is the defensive path for a
            // queue that changed between render and click.
            if (row.text === null || interruptUnsupported) {
                notify('error', t('steer.now.unsupported'));
                return;
            }
            await interruptRow({ id: row.id, text: row.text });
            return;
        }
        setBusy(row.id);
        try {
            await runQueueTransaction(sid, () => updateQueue(row.id, { kind: 'steer' }));
        }
        catch {
            notify('error', t('steer.nextFailed'));
        }
        finally {
            setBusy(current => current === row.id ? null : current);
        }
    };
    /**
     * Revoke a steered (yellow) or interrupting (red) row back to later: remove
     * the admitted row and re-send its text as a queued follow-up, so it lands
     * in next-turn again (the yellow flow is reversible).
     */
    const revokeToLater = async (row) => {
        if (row.text === null)
            return;
        setBusy(row.id);
        try {
            await resendRow(sid, { id: row.id, text: row.text }, false, port);
        }
        catch {
            notify('error', t('steer.revokeFailed'));
        }
        finally {
            setBusy(current => current === row.id ? null : current);
        }
    };
    /**
     * Rebuild the queue in a new order: remove every queued row, then re-send
     * the texts sequentially so the agent's next-turn list matches the new
     * order. Concurrency protection (dsh-queue-plus parity): if a remove fails
     * with queue-item-not-found, the agent already claimed that row — the
     * rebuild stops immediately and nothing is re-sent, so the changed queue
     * is never scrambled.
     */
    const rebuildQueue = async (rows, next) => {
        setBusy(REORDER_MARK);
        try {
            await rebuildRecoverably(sid, rows, next, port);
        }
        catch (error) {
            // Distinguish "the queue changed under us" from "the host refused": only
            // the first one means the reorder is stale and a retry will re-read it.
            const stale = isQueueTransactionCode(error, 'QUEUE_ROW_ALREADY_CLAIMED');
            notify('error', t(stale ? 'steer.reorderStale' : 'steer.reorderFailed'));
        }
        finally {
            setBusy(null);
        }
    };
    /**
     * Move one queued row up/down in the FIFO order (arrow buttons).
     */
    const reorder = async (rowId, delta) => {
        const rows = queue;
        const index = rows.findIndex(row => row.id === rowId);
        const target = index + delta;
        if (index < 0 || target < 0 || target >= rows.length)
            return;
        const next = [...rows];
        const swapped = next[index];
        next[index] = next[target];
        next[target] = swapped;
        if (next.some(row => row.text === null)) {
            notify('error', t('steer.reorder.unsupported'));
            return;
        }
        await rebuildQueue(rows, next);
    };
    /**
     * Move one row to an absolute position (drag-and-drop drop handler).
     */
    const reorderTo = async (fromIndex, toIndex) => {
        if (fromIndex === toIndex)
            return;
        const rows = queue;
        if (rows[fromIndex] === undefined || rows[toIndex] === undefined)
            return;
        const next = [...rows];
        const [moved] = next.splice(fromIndex, 1);
        if (moved === undefined)
            return;
        next.splice(toIndex, 0, moved);
        if (next.some(row => row.text === null)) {
            notify('error', t('steer.reorder.unsupported'));
            return;
        }
        await rebuildQueue(rows, next);
    };
    /** Arm or execute the two-step clear confirmation. */
    const armClear = () => {
        if (confirmClear) {
            if (confirmTimer.current !== null)
                clearTimeout(confirmTimer.current);
            setConfirmClear(false);
            void clearAll();
            return;
        }
        setConfirmClear(true);
        if (confirmTimer.current !== null)
            clearTimeout(confirmTimer.current);
        confirmTimer.current = setTimeout(() => setConfirmClear(false), 3000);
    };
    /** Abort the armed clear confirmation (the explicit cancel button). */
    const cancelClear = () => {
        if (confirmTimer.current !== null)
            clearTimeout(confirmTimer.current);
        setConfirmClear(false);
    };
    /** Save an in-place edit of one detached (frozen) queued message. */
    const saveFrozenEdit = async (index) => {
        if (editing === null)
            return;
        const text = editing.text.trim();
        if (text === '') {
            setEditing(null);
            return;
        }
        if (isQueueTransactionActive(sid))
            return;
        updatePendingAt(sid, index, text);
        setEditing(null);
    };
    /**
     * Enqueue one new instruction onto the tail of the detached (frozen) queue.
     *
     * Freezing empties BOTH host bands and blocks the composer, so this
     * plugin-owned input is the only way to keep accumulating instructions while
     * paused (issue #8). The entry lands as `tier: 'queue'` — resume then replays
     * it through the same `send()` path a pre-freeze green row takes, so the two
     * are indistinguishable afterwards. Appending at the tail is deliberate:
     * "jump ahead of the rest" is the existing `movePending` affordance.
     */
    const appendFrozen = () => {
        const text = frozenDraft.trim();
        if (text === '')
            return;
        // A live transaction owns the detached list; appending now would land in a
        // list the kernel is about to overwrite.
        if (isQueueTransactionActive(sid))
            return;
        pushPending(sid, text, 'queue');
        setFrozenDraft('');
    };
    const clearAll = async () => {
        if (isQueueTransactionActive(sid))
            return;
        setClearing(true);
        // Cancel the current run and clear every pending row (queued and
        // steering alike). Removal races the agent claiming rows;
        // item-not-found is a normal convergence and must not surface.
        const pending = [...queue, ...steering];
        try {
            await runQueueTransaction(sid, async () => {
                await cancel();
                for (const row of pending) {
                    try {
                        await updateQueue(row.id, { kind: 'remove' });
                    }
                    catch (error) {
                        // Claimed already: the agent owns it, which is the same end state.
                        if (!isQueueTransactionCode(error, 'QUEUE_ROW_ALREADY_CLAIMED')
                            && !(error instanceof Error && error.message.includes('queue-item-not-found')))
                            throw error;
                    }
                }
            });
        }
        catch {
            notify('error', t('steer.clearFailed'));
        }
        finally {
            setClearing(false);
        }
    };
    return (_jsx("div", { className: css.dock, "data-steer-dock": "", children: _jsxs("div", { className: css.panel, children: [_jsxs("div", { className: css.toolbar, children: [_jsxs("button", { type: "button", className: css.header, "aria-controls": listId, "aria-expanded": expanded, disabled: queue.length <= 1 || interactionActive, onClick: () => { collapseTouched.current = true; setCollapsed(value => !value); }, children: [_jsx("span", { className: css.lead, "aria-hidden": true, children: _jsx(IconQueueOutlineMedium, {}) }), queue.length > 0 && (_jsx("span", { className: css.count, children: t('queue.count', { n: queue.length }) })), queue.length > 1 && (_jsx("span", { className: css.chevron, "aria-hidden": true, children: expanded ? _jsx(IconChevronDownOutlineMedium, {}) : _jsx(IconChevronUpOutlineMedium, {}) }))] }), _jsxs("div", { className: css.toolbarActions, children: [confirmClear && (_jsx("button", { type: "button", className: css.clearCancel, "aria-label": t('steer.clear.cancel'), disabled: clearing || busy !== null || nothingPending, onClick: cancelClear, children: _jsx("span", { className: css.clearLabel, children: t('steer.clear.cancel') }) })), _jsx(Tooltip, { label: confirmClear ? t('steer.clear.confirm') : t('steer.clear'), side: "top", delayMs: 500, children: _jsxs("button", { type: "button", className: `${css.clear} ${confirmClear ? css.clearConfirm : ''}`, "aria-label": confirmClear ? t('steer.clear.confirm') : t('steer.clear'), disabled: clearing || busy !== null || nothingPending, onClick: armClear, children: [_jsx(IconTrashOutlineMedium, { size: 14 }), _jsx("span", { className: css.clearLabel, children: confirmClear ? t('steer.clear.confirm') : t('steer.clear') })] }) })] })] }), frozen && (_jsx("div", { className: css.frozenBanner, role: "status", children: t('steer.frozen') })), frozen && frozenPending.length > 0 && (_jsx("ul", { className: css.frozenList, "data-testid": "frozen-list", children: frozenPending.map((entry, i) => {
                        const editingFrozen = editing?.id === `frozen:${i}`;
                        const text = entry.text;
                        return (_jsxs("li", { className: `${css.frozenRow} ${dragOver === i && frozen ? css.rowDragOver : ''}`, "data-tier": entry.tier === 'force' ? 'now' : entry.tier === 'safe_point' ? 'next' : 'later', "data-editing": editingFrozen ? '' : undefined, draggable: !editingFrozen, title: !editingFrozen ? t('steer.dragReorder') : undefined, onDragStart: (event) => {
                                if (editingFrozen)
                                    return;
                                dragIndex.current = i;
                                event.dataTransfer.effectAllowed = 'move';
                                // Some engines only start HTML5 drag once data is set.
                                event.dataTransfer.setData('text/plain', String(i));
                            }, onDragOver: (event) => {
                                if (dragIndex.current === null)
                                    return;
                                event.preventDefault();
                                setDragOver(i);
                            }, onDrop: (event) => {
                                event.preventDefault();
                                const from = dragIndex.current;
                                dragIndex.current = null;
                                setDragOver(null);
                                if (from !== null && !isQueueTransactionActive(sid))
                                    movePending(sid, from, i);
                            }, onDragEnd: () => {
                                dragIndex.current = null;
                                setDragOver(null);
                            }, children: [_jsx("span", { className: css.lead, "aria-hidden": true, children: _jsx(IconQueueOutlineMedium, {}) }), _jsx(SteerBadge, { tier: entry.tier === 'force' ? 'now' : entry.tier === 'safe_point' ? 'next' : 'later', t: t }), editingFrozen
                                    ? (_jsx("textarea", { ref: editorRef, autoFocus: true, className: css.editor, "aria-label": t('queue.edit'), rows: 1, value: editing?.text ?? text, onChange: (event) => { setEditing({ id: `frozen:${i}`, text: event.currentTarget.value }); }, onInput: (event) => { resizeEditor(event.currentTarget); }, onKeyDown: (event) => {
                                            if (event.key === 'Escape') {
                                                setEditing(null);
                                                return;
                                            }
                                            if (event.key === 'Enter' && !event.shiftKey && !event.nativeEvent.isComposing) {
                                                event.preventDefault();
                                                void saveFrozenEdit(i);
                                            }
                                        } }))
                                    : _jsx("span", { className: css.preview, children: text }), _jsx("div", { className: css.actions, children: editingFrozen ? (_jsxs(_Fragment, { children: [_jsx(Tooltip, { label: t('queue.save'), side: "bottom", delayMs: 500, children: _jsx("button", { type: "button", className: css.action, "aria-label": t('queue.save'), disabled: editing === null || editing.text.trim() === '', onClick: () => { void saveFrozenEdit(i); }, children: _jsx(IconCheckOutlineMedium, { size: 14 }) }) }), _jsx(Tooltip, { label: t('queue.cancelEdit'), side: "bottom", delayMs: 500, children: _jsx("button", { type: "button", className: css.action, "aria-label": t('queue.cancelEdit'), onClick: () => { setEditing(null); }, children: _jsx(IconCloseOutlineMedium, { size: 14 }) }) })] })) : (_jsxs(_Fragment, { children: [_jsx(Tooltip, { label: t('steer.moveUp'), side: "bottom", delayMs: 500, disabled: i === 0, children: _jsx("button", { type: "button", className: css.action, "aria-label": t('steer.moveUp'), disabled: i === 0, onClick: () => { if (!isQueueTransactionActive(sid))
                                                        movePending(sid, i, i - 1); }, children: _jsx(IconChevronUpOutlineMedium, {}) }) }), _jsx(Tooltip, { label: t('steer.moveDown'), side: "bottom", delayMs: 500, disabled: i === frozenPending.length - 1, children: _jsx("button", { type: "button", className: css.action, "aria-label": t('steer.moveDown'), disabled: i === frozenPending.length - 1, onClick: () => { if (!isQueueTransactionActive(sid))
                                                        movePending(sid, i, i + 1); }, children: _jsx(IconChevronDownOutlineMedium, {}) }) }), _jsx(Tooltip, { label: t('queue.edit'), side: "bottom", delayMs: 500, children: _jsx("button", { type: "button", className: css.action, "aria-label": t('queue.edit'), onClick: () => { if (isQueueTransactionActive(sid))
                                                        return; setEditing({ id: `frozen:${i}`, text }); }, children: _jsx(IconEditOutlineMedium, { size: 14 }) }) }), _jsx(Tooltip, { label: t('queue.remove'), side: "bottom", delayMs: 500, children: _jsx("button", { type: "button", className: css.action, "aria-label": t('queue.remove'), onClick: () => { if (!isQueueTransactionActive(sid))
                                                        removePendingAt(sid, i); }, children: _jsx(IconTrashOutlineMedium, { size: 14 }) }) }), _jsxs("span", { className: css.plan, role: "group", "aria-label": t('steer.later.aria'), children: [_jsx(Tooltip, { label: t('steer.now'), side: "bottom", delayMs: 500, portal: true, children: _jsx("button", { type: "button", className: `${css.tier} ${css.tierNow}`, "aria-label": t('steer.now'), "aria-pressed": entry.tier === 'force' || undefined, onClick: () => { if (!isQueueTransactionActive(sid))
                                                                setTierAt(sid, i, 'force'); }, children: _jsx("span", { className: css.dot, "aria-hidden": true }) }) }), _jsx(Tooltip, { label: t('steer.next'), side: "bottom", delayMs: 500, portal: true, children: _jsx("button", { type: "button", className: `${css.tier} ${css.tierNext}`, "aria-label": t('steer.next'), "aria-pressed": entry.tier === 'safe_point' || undefined, onClick: () => { if (!isQueueTransactionActive(sid))
                                                                setTierAt(sid, i, 'safe_point'); }, children: _jsx("span", { className: css.dot, "aria-hidden": true }) }) }), _jsx(Tooltip, { label: t('steer.later'), side: "bottom", delayMs: 500, portal: true, children: _jsx("button", { type: "button", className: `${css.tier} ${css.tierLater}`, "aria-label": t('steer.later'), "aria-pressed": entry.tier === 'queue' || undefined, onClick: () => { if (!isQueueTransactionActive(sid))
                                                                setTierAt(sid, i, 'queue'); }, children: _jsx("span", { className: css.dot, "aria-hidden": true }) }) })] })] })) }), _jsx("span", { className: css.frozenMark, children: t('steer.frozenBadge') })] }, i));
                    }) })), frozen && (_jsxs("div", { className: css.frozenAdd, children: [_jsx("input", { type: "text", className: css.frozenAddInput, value: frozenDraft, placeholder: t('steer.frozenAdd.placeholder'), "aria-label": t('steer.frozenAdd.placeholder'), onChange: (event) => { setFrozenDraft(event.currentTarget.value); }, onKeyDown: (event) => {
                                // An IME candidate-confirm Enter carries `isComposing`; sending
                                // on it would submit half a pinyin buffer (same guard as the
                                // in-place editors above).
                                if (event.key === 'Enter' && !event.nativeEvent.isComposing) {
                                    event.preventDefault();
                                    appendFrozen();
                                }
                            } }), _jsx(Tooltip, { label: t('steer.frozenAdd'), side: "bottom", delayMs: 500, children: _jsx("button", { type: "button", className: css.action, "aria-label": t('steer.frozenAdd'), disabled: frozenDraft.trim() === '', onClick: appendFrozen, children: _jsx(IconCheckOutlineMedium, { size: 14 }) }) })] })), _jsx("ul", { id: listId, className: css.list, hidden: !listVisible, children: listVisible && queue.map((row, index) => (_jsxs("li", { className: `${css.row} ${dragOver === index ? css.rowDragOver : ''}`, "data-tier": badgeFor('queued') ?? undefined, "data-editing": editing?.id === row.id ? '' : undefined, draggable: queueMutable && !reorderUnsupported && busy === null && !frozen, title: queueMutable && !reorderUnsupported && busy === null && !frozen ? t('steer.dragReorder') : undefined, onDragStart: (event) => {
                            dragIndex.current = index;
                            event.dataTransfer.effectAllowed = 'move';
                            // Some engines only start HTML5 drag once data is set.
                            event.dataTransfer.setData('text/plain', String(index));
                        }, onDragOver: (event) => {
                            if (dragIndex.current === null)
                                return;
                            event.preventDefault();
                            setDragOver(index);
                        }, onDrop: (event) => {
                            event.preventDefault();
                            const from = dragIndex.current;
                            dragIndex.current = null;
                            setDragOver(null);
                            if (from !== null)
                                void reorderTo(from, index);
                        }, onDragEnd: () => {
                            dragIndex.current = null;
                            setDragOver(null);
                        }, children: [queue.length === 1 && _jsx("span", { className: css.lead, "aria-hidden": true, children: _jsx(IconQueueOutlineMedium, {}) }), _jsx(SteerBadge, { tier: badgeFor('queued'), t: t }), editing?.id === row.id
                                ? (_jsx("textarea", { ref: editorRef, autoFocus: true, className: css.editor, "aria-label": t('queue.edit'), rows: 1, value: editing.text, onChange: (event) => { setEditing({ id: row.id, text: event.currentTarget.value }); }, onInput: (event) => { resizeEditor(event.currentTarget); }, onKeyDown: (event) => {
                                        if (event.key === 'Escape') {
                                            setEditing(null);
                                            return;
                                        }
                                        // Plain Enter saves; Shift+Enter keeps editing (newline).
                                        if (event.key === 'Enter' && !event.shiftKey && !event.nativeEvent.isComposing) {
                                            event.preventDefault();
                                            void saveEdit();
                                        }
                                    } }))
                                : _jsx("span", { className: css.preview, children: row.text }), queueMutable && _jsx("div", { className: css.actions, children: editing?.id === row.id
                                    ? (_jsxs(_Fragment, { children: [_jsx(Tooltip, { label: t('queue.save'), side: "bottom", delayMs: 500, children: _jsx("button", { type: "button", className: css.action, "aria-label": t('queue.save'), disabled: busy !== null || editing.text.trim() === '', onClick: () => { void saveEdit(); }, children: _jsx(IconCheckOutlineMedium, { size: 14 }) }) }), _jsx(Tooltip, { label: t('queue.cancelEdit'), side: "bottom", delayMs: 500, children: _jsx("button", { type: "button", className: css.action, "aria-label": t('queue.cancelEdit'), disabled: busy !== null, onClick: () => { setEditing(null); }, children: _jsx(IconCloseOutlineMedium, { size: 14 }) }) })] }))
                                    : (_jsxs(_Fragment, { children: [_jsx(Tooltip, { label: t('steer.moveUp'), side: "bottom", delayMs: 500, disabled: frozen || reorderUnsupported, children: _jsx("button", { type: "button", className: css.action, "aria-label": t('steer.moveUp'), title: reorderUnsupported ? t('steer.reorder.unsupported') : undefined, disabled: busy !== null || frozen || reorderUnsupported, onClick: () => { void reorder(row.id, -1); }, children: _jsx(IconChevronUpOutlineMedium, {}) }) }), _jsx(Tooltip, { label: t('steer.moveDown'), side: "bottom", delayMs: 500, disabled: frozen || reorderUnsupported, children: _jsx("button", { type: "button", className: css.action, "aria-label": t('steer.moveDown'), title: reorderUnsupported ? t('steer.reorder.unsupported') : undefined, disabled: busy !== null || frozen || reorderUnsupported, onClick: () => { void reorder(row.id, 1); }, children: _jsx(IconChevronDownOutlineMedium, {}) }) }), _jsx(Tooltip, { label: t('queue.edit'), side: "bottom", delayMs: 500, disabled: row.text === null, children: _jsx("button", { type: "button", className: css.action, "aria-label": t('queue.edit'), title: row.text === null ? t('queue.edit.unsupported') : undefined, disabled: busy !== null || row.text === null, onClick: () => {
                                                        if (row.text !== null)
                                                            setEditing({ id: row.id, text: row.text ?? '' });
                                                    }, children: _jsx(IconEditOutlineMedium, { size: 14 }) }) }), _jsx(Tooltip, { label: t('queue.remove'), side: "bottom", delayMs: 500, children: _jsx("button", { type: "button", className: css.action, "aria-label": t('queue.remove'), disabled: busy !== null, onClick: () => {
                                                        void applyAction(row.id, { kind: 'remove' }, t('queue.removeFailed'));
                                                    }, children: _jsx(IconTrashOutlineMedium, { size: 14 }) }) }), _jsxs("span", { className: css.plan, role: "group", "aria-label": t('steer.later.aria'), children: [_jsx(Tooltip, { label: t('steer.now'), side: "bottom", delayMs: 500, disabled: planDisabled || interruptUnsupported, portal: true, children: _jsx("button", { type: "button", className: `${css.tier} ${css.tierNow}`, "aria-label": t('steer.now'), title: planDisabled ? t('steer.unavailable.running') : interruptUnsupported ? t('steer.now.unsupported') : undefined, disabled: busy !== null || planDisabled || interruptUnsupported, onClick: () => { void steerRow(row, 'now'); }, children: _jsx("span", { className: css.dot, "aria-hidden": true }) }) }), _jsx(Tooltip, { label: t('steer.next'), side: "bottom", delayMs: 500, disabled: planDisabled, portal: true, children: _jsx("button", { type: "button", className: `${css.tier} ${css.tierNext}`, "aria-label": t('steer.next'), title: planDisabled ? t('steer.unavailable.running') : undefined, disabled: busy !== null || planDisabled, onClick: () => { void steerRow(row, 'next'); }, children: _jsx("span", { className: css.dot, "aria-hidden": true }) }) }), _jsx(Tooltip, { label: t('steer.later'), side: "bottom", delayMs: 500, portal: true, children: _jsx("button", { type: "button", className: `${css.tier} ${css.tierLater}`, "aria-label": t('steer.later'), "aria-pressed": true, disabled: busy !== null || clearing, onClick: () => {
                                                                // Later is the default queue state; pressing it
                                                                // keeps the row queued (no-op by design).
                                                            }, children: _jsx("span", { className: css.dot, "aria-hidden": true }) }) })] })] })) })] }, row.id))) }), steering.length > 0 && (_jsx("ul", { className: css.steeringList, "data-steering-list": "", children: steering.map(row => (_jsxs("li", { className: css.row, "data-tier": badgeFor('steering') ?? undefined, children: [_jsx("span", { className: css.lead, "aria-hidden": true, children: _jsx(IconQueueOutlineMedium, {}) }), _jsx(SteerBadge, { tier: badgeFor('steering'), t: t }), _jsx("span", { className: css.preview, children: row.text }), _jsx("div", { className: css.actions, children: _jsx(Tooltip, { label: t('steer.revoke'), side: "bottom", delayMs: 500, disabled: row.text === null, children: _jsx("button", { type: "button", className: `${css.tier} ${css.tierLater}`, "aria-label": t('steer.revoke'), title: row.text === null ? t('steer.revoke.unsupported') : undefined, disabled: busy !== null || row.text === null || frozen, onClick: () => { void revokeToLater(row); }, children: _jsx("span", { className: css.dot, "aria-hidden": true }) }) }) })] }, row.id))) }))] }) }));
}
/** Badge label keys per tier. */
const BADGE_KEYS = {
    now: 'steer.badge.now',
    next: 'steer.badge.next',
    later: 'steer.badge.later',
};
/** Badge tint classes per tier (present at bundle time; typed through the css-modules declaration). */
const BADGE_CLASSES = {
    now: css.badgeNow,
    next: css.badgeNext,
    later: css.badgeLater,
};
/** One row's tier badge: colored dot + label; context rows render nothing. */
function SteerBadge({ tier, t }) {
    if (tier === null)
        return null;
    return (_jsxs("span", { className: `${css.badge} ${BADGE_CLASSES[tier]}`, "data-badge": tier, children: [_jsx("span", { className: css.dot, "aria-hidden": true }), _jsx("span", { className: css.badgeLabel, children: t(BADGE_KEYS[tier]) })] }));
}
//# sourceMappingURL=steer-queue-dock.js.map