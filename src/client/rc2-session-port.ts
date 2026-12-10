/**
 * Deliver one message into the session's NEXT STEP (the yellow tier).
 *
 * The exposed conversation `send` verb only queues into the next turn, so a
 * resumed safe_point entry used to lose its "insert at the next step boundary"
 * intent. The session face's `prompt(content, 'steer')` owns that admission:
 * the host maps `mode === 'steer'` to a steering inbox insertion.
 */

/** The session registry face this module needs (`ctx.sessions`). */
export interface Rc2SessionRegistry {
  scopeOf(ctx: unknown): string | undefined
  binding(id: string): {
    session: {
      prompt(
        content: readonly { type: 'text'; text: string }[],
        mode: 'steer',
        signal?: AbortSignal,
        requestId?: string,
      ): Promise<{ ok: boolean; error?: { code?: string; message?: string } }>
    }
  } | undefined
}

/**
 * Steer one plain-text message into the session behind `ctx`.
 * @param ctx - the agent-scoped context whose session receives the message.
 * @param sessions - the client session registry.
 * @param text - message text.
 */
export async function sendAtSafePoint(ctx: unknown, sessions: Rc2SessionRegistry, text: string): Promise<void> {
  const id = sessions.scopeOf(ctx)
  if (id === undefined) throw new Error('STEER_REQUIRES_SESSION_SCOPE')
  const binding = sessions.binding(id)
  if (binding === undefined) throw new Error('STEER_SESSION_NOT_RETAINED')
  // Unlike conversation.send(text), this preserves the next-step intent.
  const result = await binding.session.prompt([{ type: 'text', text }], 'steer')
  if (result.ok !== true) throw new Error(`STEER_ADMISSION_FAILED:${result.error?.code ?? 'unknown'}`)
}
