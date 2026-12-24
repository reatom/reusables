import { withCallHook, wrap, type FormAtom } from '@reatom/core'

/** Scroll to the first marked field or section in the submitted form. */
export const withFormScrollToError =
  (getRoot: () => HTMLElement | null | undefined) =>
  <Result, Params extends any[]>(form: FormAtom<any, any, Result, Params>) => {
    form.submit.onReject.extend(
      withCallHook(() => {
        if (typeof window === 'undefined') return
        const error = form.submit.error()
        const root = getRoot()
        if (!root) return

        // Allow the view to render validation messages before reading the DOM.
        window.requestAnimationFrame(
          wrap(() => {
            if (
              !root.isConnected ||
              getRoot() !== root ||
              form.submit.error() !== error ||
              form.submit.pending() > 0
            )
              return
            const targets = root.querySelectorAll<HTMLElement>(
              '[aria-invalid="true"], [data-form-error]',
            )
            for (const target of targets) {
              if (
                target.closest('[inert], [hidden]') ||
                target.matches(':disabled') ||
                !target.checkVisibility({ visibilityProperty: true })
              )
                continue
              target.scrollIntoView({
                block: 'center',
                behavior: window.matchMedia('(prefers-reduced-motion: reduce)')
                  .matches
                  ? 'instant'
                  : 'smooth',
              })
              target.focus({ preventScroll: true })
              break
            }
          }),
        )
      }),
    )
    return form
  }
