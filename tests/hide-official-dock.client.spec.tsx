import { expect, it } from 'vitest'
import '../src/client/steer-queue-dock.tsx'
it('keeps the official fallback dock available when the replacement cannot mount', () => {
  expect(document.querySelector('style[data-plugin-css="dsh-input-traffic/hide-official-steer"]')).toBeNull()
})
