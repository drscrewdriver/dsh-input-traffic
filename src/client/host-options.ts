import { OPTIONS_ROUTE, normalizeOptions, type InputTrafficOptions } from '../options.ts'

/**
 * Fetch the entry options the node half serves, once. Until the reply lands —
 * and forever on a node half without the route — every option is absent, so
 * callers read `current` at the moment they need it and fall back to defaults.
 */
export function loadHostOptions(): { current: InputTrafficOptions } {
  const ref: { current: InputTrafficOptions } = { current: {} }
  if (typeof fetch !== 'function') return ref
  void fetch(OPTIONS_ROUTE)
    .then(response => (response.ok ? response.json() : undefined))
    .then((body: unknown) => {
      const reply = body as { ok?: unknown; value?: unknown } | undefined
      if (reply?.ok === true) ref.current = normalizeOptions(reply.value)
    })
    .catch(() => { /* no route (older node half) or offline: keep defaults */ })
  return ref
}
