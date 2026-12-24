import { isAbort, STACK, wrap } from '@reatom/core'

const WAIT_INTERVAL_MS = 25
const WAIT_TIMEOUT_MS = 5000

type WaitOptions = { timeoutMs?: number; intervalMs?: number }

export const waitForState = <Result>(
  description: string,
  check: () => Result | Promise<Result>,
  options?: WaitOptions,
): Promise<Result> =>
  // Return the wrapped promise directly. An extra await resumes the caller after `wrap`
  // has popped the frame.
  STACK.length === 0
    ? poll(description, check, options)
    : wrap(poll(description, wrap(check), options))

const poll = async <Result>(
  description: string,
  check: () => Result | Promise<Result>,
  {
    timeoutMs = WAIT_TIMEOUT_MS,
    intervalMs = WAIT_INTERVAL_MS,
  }: WaitOptions = {},
): Promise<Result> => {
  const deadline = performance.now() + timeoutMs
  let lastError: unknown

  while (performance.now() < deadline) {
    try {
      return await check()
    } catch (error) {
      if (isAbort(error)) {
        throw error
      }
      lastError = error
    }
    const delayMs = Math.min(intervalMs, deadline - performance.now())
    await new Promise<void>((resolve) => setTimeout(resolve, delayMs))
  }

  const detail =
    lastError instanceof Error ? ` Last error: ${lastError.message}` : ''
  throw new Error(`Timed out waiting for ${description}.${detail}`, {
    cause: lastError,
  })
}
