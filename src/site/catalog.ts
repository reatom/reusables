import { action, atom, computed, context, effect, wrap } from '@reatom/core'

// Older links point to the former setup section in the catalog.
if (location.hash === '#setup')
  location.replace(import.meta.env.BASE_URL + 'setup/')

context.start(() => {
  const input = document.querySelector<HTMLInputElement>('.search input')!
  const container = document.querySelector('#rows')!
  const rows = Array.from(
    container.querySelectorAll<HTMLElement>('[data-reusable]'),
  )
  const buttons = document.querySelectorAll<HTMLButtonElement>('[data-filter]')
  const sorts = document.querySelectorAll<HTMLButtonElement>('[data-sort]')
  const empty = document.querySelector<HTMLElement>('.empty')!
  const params = new URLSearchParams(location.search)
  const search = atom(params.get('q') ?? '', 'catalog.search')
  const group = atom(
    Array.from(buttons).find((b) => b.dataset.filter === params.get('group'))
      ?.dataset.filter ?? 'all',
    'catalog.group',
  )
  const sort = atom({ key: '', direction: 1 }, 'catalog.sort')
  const clear = action(() => {
    search.set('')
    group.set('all')
    input.focus()
  }, 'catalog.clear')
  const matches = computed(() => {
    const words = search().toLowerCase().trim().split(/\s+/)
    const filter = group()
    return rows.filter(
      ({ dataset }) =>
        (filter === 'all' || filter === dataset.group) &&
        words.every((word) => dataset.search!.includes(word)),
    )
  }, 'catalog.matches')

  effect(() => {
    const url = new URL(location.href)
    for (const [key, value] of [
      ['q', search()],
      ['group', group() === 'all' ? '' : group()],
    ]) {
      if (value) url.searchParams.set(key, value)
      else url.searchParams.delete(key)
    }
    history.replaceState(null, '', url)
    input.value = search()
    for (const button of buttons)
      button.setAttribute(
        'aria-pressed',
        String(button.dataset.filter === group()),
      )
  }, 'catalog.sync')
  effect(() => {
    const results = matches()
    document.querySelector('#matches')!.textContent =
      results.length + (results.length === 1 ? ' item' : ' items')
    empty.hidden = results.length !== 0
    for (const row of rows) row.hidden = !results.includes(row)
  }, 'catalog.show')
  effect(() => {
    const { key, direction } = sort()
    if (!key) return
    for (const button of sorts) {
      const selected = key === button.dataset.sort
      button.setAttribute('aria-pressed', String(selected))
      button.dataset.order = selected ? (direction === 1 ? '↑' : '↓') : ''
      const order = direction === 1 ? 'ascending' : 'descending'
      button.setAttribute(
        'aria-label',
        button.textContent!.trim() + (selected ? ', ' + order : ''),
      )
    }
    const ordered = rows.toSorted(
      (a, b) =>
        direction *
        (key === 'name'
          ? a.dataset.reusable!.localeCompare(b.dataset.reusable!)
          : Number(a.dataset.lines) - Number(b.dataset.lines)),
    )
    container.append(...ordered)
  }, 'catalog.order')

  input.oninput = wrap(() => search.set(input.value))
  input.onkeydown = (e) => {
    if (e.isComposing || (e.key !== 'Enter' && e.key !== 'ArrowDown')) return
    const links = container.querySelectorAll<HTMLAnchorElement>(
      '.row:not([hidden]) a',
    )
    if (e.key === 'Enter') {
      if (input.value.trim() && links.length === 1) links[0].click()
    } else {
      e.preventDefault()
      links[0]?.focus()
    }
  }
  document.addEventListener('keydown', (e) => {
    if (
      e.key === '/' &&
      !document.querySelector('dialog[open]') &&
      !e.metaKey &&
      !e.ctrlKey &&
      !e.altKey &&
      !(e.target as Element).closest('input,textarea,select,[contenteditable]')
    ) {
      e.preventDefault()
      input.focus()
    }
  })
  for (const button of buttons)
    button.onclick = wrap(() => {
      group.set(button.dataset.filter!)
      const results = container.parentElement!
      if (results.getBoundingClientRect().top < 0) results.scrollIntoView()
    })
  for (const button of sorts)
    button.onclick = wrap(() => {
      const key = button.dataset.sort!
      sort.set({ key, direction: key === sort().key ? -sort().direction : 1 })
    })
  empty.querySelector('button')!.onclick = wrap(() => clear())

  const views = document.querySelectorAll<HTMLButtonElement>('[data-view]')
  function setView(view: string) {
    container.setAttribute('data-layout', view)
    for (const button of views)
      button.setAttribute('aria-pressed', String(button.dataset.view === view))
  }
  setView(container.getAttribute('data-layout')!)
  for (const button of views)
    button.onclick = () => {
      const view = button.dataset.view!
      setView(view)
      try {
        localStorage.setItem('catalog.layout', view)
      } catch {}
    }
})
