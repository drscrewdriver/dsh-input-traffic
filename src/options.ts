/**
 * Optional behaviors set from this plugin's own profile entry
 * (`cordis.patch.yml` → `- id: input-traffic` → `config:`).
 *
 * The browser half receives no entry config (client modules are created by
 * name only), so the node half serves the normalized options on one GET
 * route and the client reads them once at mount. Every option is absent by
 * default, and absent means the stock behavior.
 */
export const OPTIONS_ROUTE = '/api/input-traffic/options'

export interface InputTrafficOptions {
  /** Family-host claim rank (>= 1). Higher waits longer before claiming an
   *  orphaned `dsh-family` container; default 1. */
  familyClaimRank?: number
  /** true: leave the official queue dock visible, so it is still there if
   *  this plugin's dock fails to mount. Default false (official dock hidden). */
  officialDockFallback?: boolean
  /** true: a failed busyEnter pin also raises a blocking alert, not only a
   *  console warning. Default false. */
  pinFailureAlert?: boolean
}

/**
 * Keep only well-formed options; anything else falls back to the default.
 * @param raw - entry config as the loader passed it (may be undefined).
 */
export function normalizeOptions(raw: unknown): InputTrafficOptions {
  const config = (typeof raw === 'object' && raw !== null ? raw : {}) as Record<string, unknown>
  const out: InputTrafficOptions = {}
  const rank = config['familyClaimRank']
  if (typeof rank === 'number' && Number.isInteger(rank) && rank >= 1) out.familyClaimRank = rank
  if (config['officialDockFallback'] === true) out.officialDockFallback = true
  if (config['pinFailureAlert'] === true) out.pinFailureAlert = true
  return out
}
