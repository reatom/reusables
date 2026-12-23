import { action, atom, computed, context, effect, wrap } from '@reatom/core'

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
    document.querySelector('#count')!.textContent = String(results.length)
    document.querySelector('#matches')!.textContent =
      results.length + ' results'
    empty.hidden = results.length !== 0
    for (const row of rows) {
      row.hidden = !results.includes(row)
      document
        .querySelector(`[data-orbit="${row.dataset.reusable}"]`)!
        .classList.toggle('inactive', row.hidden)
    }
  }, 'catalog.show')
  effect(() => {
    const { key, direction } = sort()
    if (!key) return
    for (const button of sorts) {
      const selected = key === button.dataset.sort
      button.setAttribute('aria-pressed', String(selected))
      button.dataset.order = selected ? (direction === 1 ? '↑' : '↓') : ''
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
    const link = container.querySelector<HTMLAnchorElement>(
      '.row:not([hidden]) a',
    )
    if (e.key === 'Enter') link?.click()
    if (e.key === 'ArrowDown') {
      e.preventDefault()
      link?.focus()
    }
  }
  document.addEventListener('keydown', (e) => {
    if (
      e.key === '/' &&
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
    button.onclick = wrap(() => group.set(button.dataset.filter!))
  for (const button of sorts)
    button.onclick = wrap(() => {
      const key = button.dataset.sort!
      sort.set({ key, direction: key === sort().key ? -sort().direction : 1 })
    })
  empty.querySelector('button')!.onclick = wrap(() => clear())
  for (const row of rows) {
    const orbit = document.querySelector(
      `[data-orbit="${row.dataset.reusable}"]`,
    )!
    for (const event of ['mouseenter', 'focusin'])
      row.addEventListener(event, () => orbit.classList.add('picked'))
    for (const event of ['mouseleave', 'focusout'])
      row.addEventListener(event, () => orbit.classList.remove('picked'))
  }
})
