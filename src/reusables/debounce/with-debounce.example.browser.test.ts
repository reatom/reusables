import { expect, test, vi } from 'vitest'

// Not from 'test': the example runs in the default context, as in an app.
test('the example saves the note before it publishes it', async () => {
  const log: string[] = []
  vi.stubGlobal('fetch', async (url: string, init: RequestInit) => {
    log.push(`${init.method} ${url} ${init.body ?? ''}`)
    return new Response()
  })
  await import('./with-debounce.example')

  await vi.waitFor(() => expect(log).toHaveLength(2))
  expect(log).toEqual(['PUT /api/note Buy milk', 'POST /api/note/publish '])
  vi.unstubAllGlobals()
})
