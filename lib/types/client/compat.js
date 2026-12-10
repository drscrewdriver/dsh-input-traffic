/**
 * Pin the busy-Enter field through whichever durable-settings service this
 * host line carries, then hand the resolved scope to `onScope`.
 *
 * Both variants are scoped sub-injects: on a host without the service the
 * fiber waits forever WITHOUT blocking the plugin's other faces (same posture
 * as the family tab's slot-inject when the family holder is absent).
 */
export function registerSettingsFaces(ctx, deps) {
    // cordis inject 回调收到的是 (ctx, config)——服务要按名从 scope 对象上读
    // （thinking-levels 腰的同款形态；0.7.1 曾把参数当裸服务 .get/.bind 调用，
    // 每一代宿主上都是 TypeError，纤维暗死 → onScope 永不回调 → 卡永远降级）。
    const scopeInject = ctx.inject;
    // Modern hosts (0.1.7+): configForms owns cross-entry durable writes.
    scopeInject(['configForms'], (scope) => {
        const forms = scope.configForms;
        if (forms === undefined)
            return;
        const handle = forms.get(deps.namespace);
        void handle.set(deps.field, deps.value).catch((error) => { deps.onError?.(error); });
        deps.onScope(handle);
    });
    // Old hosts (≤0.1.5): namespaced durable scope via bind().
    scopeInject(['settingsScope'], (scope) => {
        const settingsScope = scope.settingsScope;
        if (settingsScope === undefined)
            return;
        const handle = settingsScope.bind({ namespace: deps.namespace });
        void handle.set(deps.field, deps.value).catch((error) => { deps.onError?.(error); });
        deps.onScope(handle);
    });
}
/**
 * Draft back-fill normalized across host lines: prefers the direct
 * `.setDraft` (0.1.7+), falls back to the `.actions` parking spot (≤0.1.5).
 * Pure shape probing on the conversation row object — no version reads.
 */
export function draftWriter(conversation, actx) {
    return (text) => {
        const row = conversation.input.for(actx);
        if (typeof row.setDraft === 'function')
            row.setDraft(text);
        else
            row.actions?.setDraft(text);
    };
}
//# sourceMappingURL=compat.js.map