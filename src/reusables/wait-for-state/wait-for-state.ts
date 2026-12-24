import { STACK, wrap } from '@reatom/core'

type WaitOptions = { timeoutMs?: number; intervalMs?: number }

export const waitForState = <Result>(
  description: string,
  check: () => Result | Promise<Result>,
  { timeoutMs = 5000, intervalMs = 25 }: WaitOptions = {},
): Promise<Result> => {
  const deadline = performance.now() + timeoutMs
  // Only failures inside the check are retryable. The caller's abort is
  // thrown by wrap before the next attempt starts.
  const attempt = async () => {
    try {
      return { value: await check() }
    } catch (error) {
      return { error }
    }
  }
  const inFrame = STACK.length > 0
  const run = inFrame ? wrap(attempt) : attempt

  const poll = async (): Promise<Result> => {
    let lastError: unknown
    do {
      const result = await run()
      if (!('error' in result)) return result.value
      lastError = result.error
      const remaining = deadline - performance.now()
      if (remaining <= 0) break
      await new Promise<void>((resolve) =>
        setTimeout(resolve, Math.min(intervalMs, remaining)),
      )
    } while (performance.now() < deadline)

    const detail =
      lastError instanceof Error ? ` Last error: ${lastError.message}` : ''
    throw new Error(`Timed out waiting for ${description}.${detail}`, {
      cause: lastError,
    })
  }
  // An extra await would resume the caller after wrap has popped the frame.
  return inFrame ? wrap(poll()) : poll()
}
