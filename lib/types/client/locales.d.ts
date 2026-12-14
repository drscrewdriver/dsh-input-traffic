/** `steer` client dictionaries (zh / en / ja / ko / fr / de / it / ru / es / pt). */
/** Dictionary namespace owned by this plugin. */
export declare const NS = "steer";
/** Simplified Chinese dictionary (the key-set source of truth). */
export declare const zh: {
    'family.title': string;
    'family.busyEnter': string;
    'family.desc': string;
    'queue.count': string;
    'queue.edit': string;
    'queue.edit.unsupported': string;
    'queue.save': string;
    'queue.cancelEdit': string;
    'queue.remove': string;
    'queue.removeFailed': string;
    'queue.editFailed': string;
    'queue.editFailed.pulledBack': string;
    'steer.inflight': string;
    'steer.now': string;
    'steer.now.aria': string;
    'steer.now.unsupported': string;
    'steer.nowFailed': string;
    'steer.next': string;
    'steer.next.aria': string;
    'steer.nextFailed': string;
    'steer.later': string;
    'steer.later.aria': string;
    'steer.revoke': string;
    'steer.revoke.aria': string;
    'steer.revoke.unsupported': string;
    'steer.revokeFailed': string;
    'steer.moveUp': string;
    'steer.moveDown': string;
    'steer.reorder.unsupported': string;
    'steer.reorderFailed': string;
    'steer.reorderStale': string;
    'steer.dragReorder': string;
    'steer.pullBack': string;
    'steer.pullBack.unsupported': string;
    'steer.pullBack.composerBusy': string;
    'steer.pullBackFailed': string;
    'steer.badge.now': string;
    'steer.badge.next': string;
    'steer.badge.later': string;
    'steer.unavailable.running': string;
    'steer.clear': string;
    'steer.clear.confirm': string;
    'steer.clear.cancel': string;
    'steer.clear.aria': string;
    'steer.clearFailed': string;
    'steer.freeze': string;
    'steer.resume': string;
    'steer.frozen': string;
    'steer.frozenInput': string;
    'steer.frozenAdd': string;
    'steer.frozenAdd.placeholder': string;
    'steer.frozenBadge': string;
    'steer.freezeFailed': string;
    'steer.resumeFailed': string;
};
/** English dictionary (keys mirror zh). */
export declare const en: Record<keyof typeof zh, string>;
/** Japanese dictionary (keys mirror zh). */
export declare const ja: Record<keyof typeof zh, string>;
/** Korean dictionary (keys mirror zh). */
export declare const ko: Record<keyof typeof zh, string>;
/** French dictionary (keys mirror zh). */
export declare const fr: Record<keyof typeof zh, string>;
/** German dictionary (keys mirror zh). */
export declare const de: Record<keyof typeof zh, string>;
/** Italian dictionary (keys mirror zh). */
export declare const it: Record<keyof typeof zh, string>;
/** Russian dictionary (keys mirror zh). */
export declare const ru: Record<keyof typeof zh, string>;
/** Spanish dictionary (keys mirror zh). */
export declare const es: Record<keyof typeof zh, string>;
/** Brazilian Portuguese dictionary (keys mirror zh). */
export declare const pt: Record<keyof typeof zh, string>;
/** Combined dictionary map covering all 10 languages. `satisfies` (not an
 * annotation) keeps the literal keys: 0.2.2-rc.3 `locale.register` requires `zh`
 * and `en` to be present in the type. */
export declare const dictionaries: {
    zh: {
        'family.title': string;
        'family.busyEnter': string;
        'family.desc': string;
        'queue.count': string;
        'queue.edit': string;
        'queue.edit.unsupported': string;
        'queue.save': string;
        'queue.cancelEdit': string;
        'queue.remove': string;
        'queue.removeFailed': string;
        'queue.editFailed': string;
        'queue.editFailed.pulledBack': string;
        'steer.inflight': string;
        'steer.now': string;
        'steer.now.aria': string;
        'steer.now.unsupported': string;
        'steer.nowFailed': string;
        'steer.next': string;
        'steer.next.aria': string;
        'steer.nextFailed': string;
        'steer.later': string;
        'steer.later.aria': string;
        'steer.revoke': string;
        'steer.revoke.aria': string;
        'steer.revoke.unsupported': string;
        'steer.revokeFailed': string;
        'steer.moveUp': string;
        'steer.moveDown': string;
        'steer.reorder.unsupported': string;
        'steer.reorderFailed': string;
        'steer.reorderStale': string;
        'steer.dragReorder': string;
        'steer.pullBack': string;
        'steer.pullBack.unsupported': string;
        'steer.pullBack.composerBusy': string;
        'steer.pullBackFailed': string;
        'steer.badge.now': string;
        'steer.badge.next': string;
        'steer.badge.later': string;
        'steer.unavailable.running': string;
        'steer.clear': string;
        'steer.clear.confirm': string;
        'steer.clear.cancel': string;
        'steer.clear.aria': string;
        'steer.clearFailed': string;
        'steer.freeze': string;
        'steer.resume': string;
        'steer.frozen': string;
        'steer.frozenInput': string;
        'steer.frozenAdd': string;
        'steer.frozenAdd.placeholder': string;
        'steer.frozenBadge': string;
        'steer.freezeFailed': string;
        'steer.resumeFailed': string;
    };
    en: Record<"family.desc" | "family.busyEnter" | "steer.badge.now" | "steer.badge.next" | "steer.badge.later" | "queue.editFailed.pulledBack" | "queue.editFailed" | "steer.nowFailed" | "steer.now.unsupported" | "steer.nextFailed" | "steer.revokeFailed" | "steer.reorderStale" | "steer.reorderFailed" | "steer.reorder.unsupported" | "steer.clearFailed" | "steer.frozen" | "steer.dragReorder" | "steer.frozenAdd.placeholder" | "steer.frozenAdd" | "queue.count" | "steer.clear.cancel" | "steer.clear.confirm" | "steer.clear" | "queue.edit" | "steer.frozenBadge" | "queue.save" | "queue.cancelEdit" | "steer.moveUp" | "steer.moveDown" | "queue.remove" | "steer.later.aria" | "steer.revoke" | "steer.now" | "steer.next" | "steer.later" | "queue.edit.unsupported" | "steer.revoke.unsupported" | "steer.unavailable.running" | "queue.removeFailed" | "steer.frozenInput" | "steer.freezeFailed" | "steer.resumeFailed" | "steer.resume" | "steer.freeze" | "family.title" | "steer.inflight" | "steer.now.aria" | "steer.next.aria" | "steer.revoke.aria" | "steer.pullBack" | "steer.pullBack.unsupported" | "steer.pullBack.composerBusy" | "steer.pullBackFailed" | "steer.clear.aria", string>;
    ja: Record<"family.desc" | "family.busyEnter" | "steer.badge.now" | "steer.badge.next" | "steer.badge.later" | "queue.editFailed.pulledBack" | "queue.editFailed" | "steer.nowFailed" | "steer.now.unsupported" | "steer.nextFailed" | "steer.revokeFailed" | "steer.reorderStale" | "steer.reorderFailed" | "steer.reorder.unsupported" | "steer.clearFailed" | "steer.frozen" | "steer.dragReorder" | "steer.frozenAdd.placeholder" | "steer.frozenAdd" | "queue.count" | "steer.clear.cancel" | "steer.clear.confirm" | "steer.clear" | "queue.edit" | "steer.frozenBadge" | "queue.save" | "queue.cancelEdit" | "steer.moveUp" | "steer.moveDown" | "queue.remove" | "steer.later.aria" | "steer.revoke" | "steer.now" | "steer.next" | "steer.later" | "queue.edit.unsupported" | "steer.revoke.unsupported" | "steer.unavailable.running" | "queue.removeFailed" | "steer.frozenInput" | "steer.freezeFailed" | "steer.resumeFailed" | "steer.resume" | "steer.freeze" | "family.title" | "steer.inflight" | "steer.now.aria" | "steer.next.aria" | "steer.revoke.aria" | "steer.pullBack" | "steer.pullBack.unsupported" | "steer.pullBack.composerBusy" | "steer.pullBackFailed" | "steer.clear.aria", string>;
    ko: Record<"family.desc" | "family.busyEnter" | "steer.badge.now" | "steer.badge.next" | "steer.badge.later" | "queue.editFailed.pulledBack" | "queue.editFailed" | "steer.nowFailed" | "steer.now.unsupported" | "steer.nextFailed" | "steer.revokeFailed" | "steer.reorderStale" | "steer.reorderFailed" | "steer.reorder.unsupported" | "steer.clearFailed" | "steer.frozen" | "steer.dragReorder" | "steer.frozenAdd.placeholder" | "steer.frozenAdd" | "queue.count" | "steer.clear.cancel" | "steer.clear.confirm" | "steer.clear" | "queue.edit" | "steer.frozenBadge" | "queue.save" | "queue.cancelEdit" | "steer.moveUp" | "steer.moveDown" | "queue.remove" | "steer.later.aria" | "steer.revoke" | "steer.now" | "steer.next" | "steer.later" | "queue.edit.unsupported" | "steer.revoke.unsupported" | "steer.unavailable.running" | "queue.removeFailed" | "steer.frozenInput" | "steer.freezeFailed" | "steer.resumeFailed" | "steer.resume" | "steer.freeze" | "family.title" | "steer.inflight" | "steer.now.aria" | "steer.next.aria" | "steer.revoke.aria" | "steer.pullBack" | "steer.pullBack.unsupported" | "steer.pullBack.composerBusy" | "steer.pullBackFailed" | "steer.clear.aria", string>;
    fr: Record<"family.desc" | "family.busyEnter" | "steer.badge.now" | "steer.badge.next" | "steer.badge.later" | "queue.editFailed.pulledBack" | "queue.editFailed" | "steer.nowFailed" | "steer.now.unsupported" | "steer.nextFailed" | "steer.revokeFailed" | "steer.reorderStale" | "steer.reorderFailed" | "steer.reorder.unsupported" | "steer.clearFailed" | "steer.frozen" | "steer.dragReorder" | "steer.frozenAdd.placeholder" | "steer.frozenAdd" | "queue.count" | "steer.clear.cancel" | "steer.clear.confirm" | "steer.clear" | "queue.edit" | "steer.frozenBadge" | "queue.save" | "queue.cancelEdit" | "steer.moveUp" | "steer.moveDown" | "queue.remove" | "steer.later.aria" | "steer.revoke" | "steer.now" | "steer.next" | "steer.later" | "queue.edit.unsupported" | "steer.revoke.unsupported" | "steer.unavailable.running" | "queue.removeFailed" | "steer.frozenInput" | "steer.freezeFailed" | "steer.resumeFailed" | "steer.resume" | "steer.freeze" | "family.title" | "steer.inflight" | "steer.now.aria" | "steer.next.aria" | "steer.revoke.aria" | "steer.pullBack" | "steer.pullBack.unsupported" | "steer.pullBack.composerBusy" | "steer.pullBackFailed" | "steer.clear.aria", string>;
    de: Record<"family.desc" | "family.busyEnter" | "steer.badge.now" | "steer.badge.next" | "steer.badge.later" | "queue.editFailed.pulledBack" | "queue.editFailed" | "steer.nowFailed" | "steer.now.unsupported" | "steer.nextFailed" | "steer.revokeFailed" | "steer.reorderStale" | "steer.reorderFailed" | "steer.reorder.unsupported" | "steer.clearFailed" | "steer.frozen" | "steer.dragReorder" | "steer.frozenAdd.placeholder" | "steer.frozenAdd" | "queue.count" | "steer.clear.cancel" | "steer.clear.confirm" | "steer.clear" | "queue.edit" | "steer.frozenBadge" | "queue.save" | "queue.cancelEdit" | "steer.moveUp" | "steer.moveDown" | "queue.remove" | "steer.later.aria" | "steer.revoke" | "steer.now" | "steer.next" | "steer.later" | "queue.edit.unsupported" | "steer.revoke.unsupported" | "steer.unavailable.running" | "queue.removeFailed" | "steer.frozenInput" | "steer.freezeFailed" | "steer.resumeFailed" | "steer.resume" | "steer.freeze" | "family.title" | "steer.inflight" | "steer.now.aria" | "steer.next.aria" | "steer.revoke.aria" | "steer.pullBack" | "steer.pullBack.unsupported" | "steer.pullBack.composerBusy" | "steer.pullBackFailed" | "steer.clear.aria", string>;
    it: Record<"family.desc" | "family.busyEnter" | "steer.badge.now" | "steer.badge.next" | "steer.badge.later" | "queue.editFailed.pulledBack" | "queue.editFailed" | "steer.nowFailed" | "steer.now.unsupported" | "steer.nextFailed" | "steer.revokeFailed" | "steer.reorderStale" | "steer.reorderFailed" | "steer.reorder.unsupported" | "steer.clearFailed" | "steer.frozen" | "steer.dragReorder" | "steer.frozenAdd.placeholder" | "steer.frozenAdd" | "queue.count" | "steer.clear.cancel" | "steer.clear.confirm" | "steer.clear" | "queue.edit" | "steer.frozenBadge" | "queue.save" | "queue.cancelEdit" | "steer.moveUp" | "steer.moveDown" | "queue.remove" | "steer.later.aria" | "steer.revoke" | "steer.now" | "steer.next" | "steer.later" | "queue.edit.unsupported" | "steer.revoke.unsupported" | "steer.unavailable.running" | "queue.removeFailed" | "steer.frozenInput" | "steer.freezeFailed" | "steer.resumeFailed" | "steer.resume" | "steer.freeze" | "family.title" | "steer.inflight" | "steer.now.aria" | "steer.next.aria" | "steer.revoke.aria" | "steer.pullBack" | "steer.pullBack.unsupported" | "steer.pullBack.composerBusy" | "steer.pullBackFailed" | "steer.clear.aria", string>;
    ru: Record<"family.desc" | "family.busyEnter" | "steer.badge.now" | "steer.badge.next" | "steer.badge.later" | "queue.editFailed.pulledBack" | "queue.editFailed" | "steer.nowFailed" | "steer.now.unsupported" | "steer.nextFailed" | "steer.revokeFailed" | "steer.reorderStale" | "steer.reorderFailed" | "steer.reorder.unsupported" | "steer.clearFailed" | "steer.frozen" | "steer.dragReorder" | "steer.frozenAdd.placeholder" | "steer.frozenAdd" | "queue.count" | "steer.clear.cancel" | "steer.clear.confirm" | "steer.clear" | "queue.edit" | "steer.frozenBadge" | "queue.save" | "queue.cancelEdit" | "steer.moveUp" | "steer.moveDown" | "queue.remove" | "steer.later.aria" | "steer.revoke" | "steer.now" | "steer.next" | "steer.later" | "queue.edit.unsupported" | "steer.revoke.unsupported" | "steer.unavailable.running" | "queue.removeFailed" | "steer.frozenInput" | "steer.freezeFailed" | "steer.resumeFailed" | "steer.resume" | "steer.freeze" | "family.title" | "steer.inflight" | "steer.now.aria" | "steer.next.aria" | "steer.revoke.aria" | "steer.pullBack" | "steer.pullBack.unsupported" | "steer.pullBack.composerBusy" | "steer.pullBackFailed" | "steer.clear.aria", string>;
    es: Record<"family.desc" | "family.busyEnter" | "steer.badge.now" | "steer.badge.next" | "steer.badge.later" | "queue.editFailed.pulledBack" | "queue.editFailed" | "steer.nowFailed" | "steer.now.unsupported" | "steer.nextFailed" | "steer.revokeFailed" | "steer.reorderStale" | "steer.reorderFailed" | "steer.reorder.unsupported" | "steer.clearFailed" | "steer.frozen" | "steer.dragReorder" | "steer.frozenAdd.placeholder" | "steer.frozenAdd" | "queue.count" | "steer.clear.cancel" | "steer.clear.confirm" | "steer.clear" | "queue.edit" | "steer.frozenBadge" | "queue.save" | "queue.cancelEdit" | "steer.moveUp" | "steer.moveDown" | "queue.remove" | "steer.later.aria" | "steer.revoke" | "steer.now" | "steer.next" | "steer.later" | "queue.edit.unsupported" | "steer.revoke.unsupported" | "steer.unavailable.running" | "queue.removeFailed" | "steer.frozenInput" | "steer.freezeFailed" | "steer.resumeFailed" | "steer.resume" | "steer.freeze" | "family.title" | "steer.inflight" | "steer.now.aria" | "steer.next.aria" | "steer.revoke.aria" | "steer.pullBack" | "steer.pullBack.unsupported" | "steer.pullBack.composerBusy" | "steer.pullBackFailed" | "steer.clear.aria", string>;
    pt: Record<"family.desc" | "family.busyEnter" | "steer.badge.now" | "steer.badge.next" | "steer.badge.later" | "queue.editFailed.pulledBack" | "queue.editFailed" | "steer.nowFailed" | "steer.now.unsupported" | "steer.nextFailed" | "steer.revokeFailed" | "steer.reorderStale" | "steer.reorderFailed" | "steer.reorder.unsupported" | "steer.clearFailed" | "steer.frozen" | "steer.dragReorder" | "steer.frozenAdd.placeholder" | "steer.frozenAdd" | "queue.count" | "steer.clear.cancel" | "steer.clear.confirm" | "steer.clear" | "queue.edit" | "steer.frozenBadge" | "queue.save" | "queue.cancelEdit" | "steer.moveUp" | "steer.moveDown" | "queue.remove" | "steer.later.aria" | "steer.revoke" | "steer.now" | "steer.next" | "steer.later" | "queue.edit.unsupported" | "steer.revoke.unsupported" | "steer.unavailable.running" | "queue.removeFailed" | "steer.frozenInput" | "steer.freezeFailed" | "steer.resumeFailed" | "steer.resume" | "steer.freeze" | "family.title" | "steer.inflight" | "steer.now.aria" | "steer.next.aria" | "steer.revoke.aria" | "steer.pullBack" | "steer.pullBack.unsupported" | "steer.pullBack.composerBusy" | "steer.pullBackFailed" | "steer.clear.aria", string>;
};
/** Dictionary key union. */
export type SteerKey = keyof typeof zh;
//# sourceMappingURL=locales.d.ts.map