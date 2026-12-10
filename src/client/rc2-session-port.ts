/** The rc.2 public session binding owns steer-mode admission. */
export interface Rc2SessionRegistry {
  scopeOf(ctx: unknown): string | undefined
  binding(id: string): { session: {
    prompt(content: readonly { type: 'text'; text: string }[], mode: 'steer', signal?: AbortSignal, requestId?: string): Promise<{ ok: boolean; error?: { code?: string; message?: string } }>
  } } | undefined
}
export async function sendAtSafePoint(ctx: unknown, sessions: Rc2SessionRegistry, text: string): Promise<void> {
  const id = sessions.scopeOf(ctx)
  if (id === undefined) throw new Error('STEER_REQUIRES_SESSION_SCOPE')
  const binding = sessions.binding(id)
  if (!binding) throw new Error('STEER_SESSION_NOT_RETAINED')
  // Unlike conversation.send(text), this preserves yellow-tier next-step intent.
  const result = await binding.session.prompt([{ type: 'text', text }], 'steer')
  if (!result.ok) throw new Error(`STEER_ADMISSION_FAILED:${result.error?.code ?? 'unknown'}`)
}
