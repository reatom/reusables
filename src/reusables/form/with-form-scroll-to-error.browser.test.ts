import { reatomForm, sleep, wrap } from '@reatom/core'
import { expect, test, vi } from 'test'
import { withFormScrollToError } from './with-form-scroll-to-error'

const nextFrame = () => new Promise(requestAnimationFrame)
const reject = () => {
  throw new Error('Review your entries')
}

test('finds a section rendered after rejection inside the submitted form', async () => {
  const panel = document.createElement('div')
  panel.innerHTML = `<input aria-invalid="true"><form>
    <input aria-invalid="true" hidden>
    <input aria-invalid="true" disabled>
    <span role="alert">Unrelated alert</span>
    <input aria-invalid="true">
  </form>`
  document.body.append(panel)
  try {
    const root = panel.querySelector('form')!
    const form = reatomForm({}, { onSubmit: reject }).extend(
      withFormScrollToError(() => root),
    )
    await wrap(expect(form.submit()).rejects.toThrow('Review'))
    const section = document.createElement('p')
    section.tabIndex = -1
    section.dataset.formError = ''
    section.textContent = 'Add a row'
    root.lastElementChild!.before(section)
    const scroll = vi
      .spyOn(section, 'scrollIntoView')
      .mockImplementation(() => {})
    await wrap(nextFrame())
    expect(document.activeElement).toBe(section)
    expect(scroll).toHaveBeenCalledExactlyOnceWith({
      behavior: matchMedia('(prefers-reduced-motion: reduce)').matches
        ? 'instant'
        : 'smooth',
      block: 'center',
    })
    section.remove()
    await wrap(expect(form.submit()).rejects.toThrow('Review'))
    await wrap(nextFrame())
    expect(document.activeElement).toBe(root.lastElementChild)
  } finally {
    panel.remove()
  }
})

test('reset and replacement invalidate a queued scroll', async () => {
  const root = document.createElement('form')
  root.innerHTML = '<input aria-invalid="true">'
  document.body.append(root)
  try {
    let current: HTMLElement | null = root
    const form = reatomForm({}, { onSubmit: reject }).extend(
      withFormScrollToError(() => current),
    )
    const scroll = vi.spyOn(root.firstElementChild!, 'scrollIntoView')
    await wrap(expect(form.submit()).rejects.toThrow('Review'))
    form.reset()
    await wrap(nextFrame())
    await wrap(expect(form.submit()).rejects.toThrow('Review'))
    current = null
    await wrap(nextFrame())
    expect(scroll).not.toHaveBeenCalled()
  } finally {
    root.remove()
  }
})

test('a new submit invalidates a queued scroll', async () => {
  const root = document.createElement('form')
  root.innerHTML = '<input aria-invalid="true">'
  document.body.append(root)
  try {
    let submits = 0
    const form = reatomForm(
      {},
      {
        onSubmit: async () => {
          if (submits++ === 0) reject()
          await wrap(sleep(100))
        },
      },
    ).extend(withFormScrollToError(() => root))
    const scroll = vi.spyOn(root.firstElementChild!, 'scrollIntoView')
    await wrap(expect(form.submit()).rejects.toThrow('Review'))
    const retry = form.submit()
    await wrap(nextFrame())
    await wrap(retry)
    expect(scroll).not.toHaveBeenCalled()
  } finally {
    root.remove()
  }
})
