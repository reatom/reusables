type FetchInput = Parameters<typeof window.fetch>[0]
type FetchSignal = RequestInit['signal']

export type FetchAbortProbe = {
  install: () => void
  restore: () => void
  waitForStart: () => Promise<void>
  waitForAbort: () => Promise<void>
  readonly aborted: boolean
  label: string
}

export type FetchAbortOptions = {
  assertLoading?: () => Promise<unknown>
  timeoutMs?: number
}

const createDeferred = () => {
  let settled = false
  let resolve: () => void = () => undefined
  const promise = new Promise<void>((done) => {
    resolve = done
  })
  return {
    promise,
    get settled() {
      return settled
    },
    resolve() {
      settled = true
      resolve()
    },
  }
}

const rejectAfter = (ms: number, message: string) => {
  let timeout: ReturnType<typeof globalThis.setTimeout> | undefined
  const promise = new Promise<never>((_, reject) => {
    timeout = globalThis.setTimeout(() => reject(new Error(message)), ms)
  })

  return {
    clear: () => {
      if (timeout !== undefined) globalThis.clearTimeout(timeout)
    },
    promise,
  }
}

const withTimeout = async <T>(
  promise: Promise<T>,
  ms: number,
  message: string,
) => {
  const timeout = rejectAfter(ms, message)
  try {
    return await Promise.race([promise, timeout.promise])
  } finally {
    timeout.clear()
  }
}

const requestUrl = (input: FetchInput) =>
  typeof input === 'string'
    ? input
    : input instanceof URL
      ? input.toString()
      : input.url

const requestSignal = (input: FetchInput) =>
  input instanceof Request ? input.signal : undefined

/**
 * Creates a browser-test probe for fetch requests that are aborted on cleanup.
 *
 * Call `install` before triggering the request and `restore` during test
 * cleanup. The probe watches the first matching `window.fetch` call and its
 * abort signal without changing the wrapped fetch implementation.
 */
export const createFetchAbortProbe = (
  match: string | ((url: string) => boolean),
  label = String(match),
): FetchAbortProbe => {
  const matches =
    typeof match === 'string' ? (url: string) => url.includes(match) : match
  let restoreFetch = () => undefined
  let started = createDeferred()
  let aborted = createDeferred()

  const reset = () => {
    started = createDeferred()
    aborted = createDeferred()
  }

  const watchSignal = (signal: FetchSignal, stop: AbortSignal) => {
    if (!signal) return
    if (signal.aborted) aborted.resolve()
    else {
      signal.addEventListener('abort', aborted.resolve, {
        once: true,
        signal: stop,
      })
    }
  }

  return {
    label,
    install: () => {
      restoreFetch()
      reset()

      const originalFetch = window.fetch
      const installed = new AbortController()
      const patchedFetch: typeof window.fetch = (input, init) => {
        // Only the first match: another request must not pass the check for it.
        if (
          !installed.signal.aborted &&
          !started.settled &&
          matches(requestUrl(input))
        ) {
          started.resolve()
          // `null` removes the signal of the request.
          const signal =
            init?.signal === undefined ? requestSignal(input) : init.signal
          watchSignal(signal, installed.signal)
        }
        return originalFetch.call(window, input, init)
      }
      window.fetch = patchedFetch

      restoreFetch = () => {
        installed.abort()
        // A later patch still calls this one, which now only passes on.
        if (window.fetch === patchedFetch) window.fetch = originalFetch
        restoreFetch = () => undefined
      }
    },
    restore: () => restoreFetch(),
    waitForStart: () => started.promise,
    waitForAbort: () => aborted.promise,
    get aborted() {
      return aborted.settled
    },
  }
}

/** Returns a setup/cleanup callback for test lifecycle hooks. */
export const fetchAbortLifecycle = (probe: FetchAbortProbe) => () => {
  probe.install()
  return () => probe.restore()
}

/**
 * Asserts that a matching loader request starts, remains loading, and is
 * aborted after navigation away from its route.
 */
export async function expectFetchAbortOnNavigation(
  probe: FetchAbortProbe,
  navigateAway: () => Promise<void>,
  options: FetchAbortOptions = {},
) {
  const timeoutMs = options.timeoutMs ?? 1_000

  await withTimeout(
    probe.waitForStart(),
    timeoutMs,
    `${probe.label} request did not start before navigation`,
  )
  await options.assertLoading?.()
  if (probe.aborted)
    throw new Error(`${probe.label} request aborted before navigation`)
  await navigateAway()
  await withTimeout(
    probe.waitForAbort(),
    timeoutMs,
    `${probe.label} request signal was not aborted after navigation`,
  )
}
