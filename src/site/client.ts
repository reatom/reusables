import { atom, computed, context, effect, wrap } from '@reatom/core'

context.start(() => {
  const root = document.documentElement
  const theme = document.querySelector<HTMLButtonElement>('#theme')!
  const system = matchMedia('(prefers-color-scheme: dark)')
  const prefersDark = atom(system.matches, 'theme.prefersDark')
  const choice = atom(root.dataset.scheme ?? '', 'theme.choice')
  const dark = computed(
    () => (choice() ? choice() === 'dark' : prefersDark()),
    'theme.dark',
  )
  system.onchange = wrap((event) => prefersDark.set(event.matches))
  theme.onclick = wrap(() => {
    const scheme = choice.set(dark() ? 'light' : 'dark')
    try {
      localStorage.setItem('scheme', scheme)
    } catch {}
  })
  effect(() => {
    root.dataset.scheme = dark() ? 'dark' : 'light'
    theme.setAttribute('aria-pressed', String(dark()))
    theme.title = dark() ? 'Use light mode' : 'Use dark mode'
  }, 'theme.apply')
})

const toast = document.querySelector('#toast')!
const dialog = document.querySelector('dialog')!
let timeout: number
for (const button of document.querySelectorAll<HTMLButtonElement>(
  '[data-copy]',
)) {
  button.onclick = async () => {
    const text =
      button.dataset.copy ||
      Array.from(
        button.closest('.file')!.querySelectorAll('code'),
        (el) => el.textContent,
      ).join('\n') + '\n'
    try {
      await navigator.clipboard.writeText(text)
      toast.textContent = 'Copied to clipboard'
      clearTimeout(timeout)
      timeout = window.setTimeout(() => (toast.textContent = ''), 1800)
    } catch {
      const field = dialog.querySelector('textarea')!
      field.value = text
      dialog.showModal()
      field.select()
    }
  }
}

const observer = new IntersectionObserver(
  (entries) => {
    for (const entry of entries) {
      if (!entry.isIntersecting) continue
      observer.unobserve(entry.target)
      const demo =
        entry.target.querySelector<HTMLElement>('[data-demo]') ??
        (entry.target as HTMLElement)
      void import('./mount')
        .then(({ mount }) => mount(demo))
        .catch((error) => {
          // Keep the static, copyable example if the demo chunk is unavailable.
          const interactive = demo.closest<HTMLElement>('.interactive')
          if (interactive) interactive.hidden = true
          console.error('Could not load the live example', error)
        })
    }
  },
  { rootMargin: '240px' },
)
for (const demo of document.querySelectorAll('[data-demo]'))
  observer.observe(demo.closest('#live') ?? demo)
document.documentElement.classList.add('client-ready')
