export async function sendAtSafePoint(ctx, sessions, text) {
    const id = sessions.scopeOf(ctx);
    if (id === undefined)
        throw new Error('STEER_REQUIRES_SESSION_SCOPE');
    const binding = sessions.binding(id);
    if (!binding)
        throw new Error('STEER_SESSION_NOT_RETAINED');
    // Unlike conversation.send(text), this preserves yellow-tier next-step intent.
    const result = await binding.session.prompt([{ type: 'text', text }], 'steer');
    if (!result.ok)
        throw new Error(`STEER_ADMISSION_FAILED:${result.error?.code ?? 'unknown'}`);
}
//# sourceMappingURL=rc2-session-port.js.map