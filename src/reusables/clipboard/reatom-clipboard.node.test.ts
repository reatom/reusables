import { describe, expect, test, vi } from 'test'

import { reatomClipboard } from './reatom-clipboard'

describe('reatomClipboard on a server', () => {
  test('does not touch the browser before the first copy', () => {
    vi.stubGlobal('navigator', undefined)
    try {
      const clipboard = reatomClipboard({ name: 'clipboard' })
      expect(clipboard()).toBe('idle')
      expect(clipboard.copy.error()).toBe(undefined)
    } finally {
      vi.unstubAllGlobals()
    }
  })
})
