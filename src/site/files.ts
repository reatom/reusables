import { atom, context, effect, wrap } from '@reatom/core'

context.start(() => {
  const bar = document.querySelector('.tabs')!
  const tabs = Array.from(bar.querySelectorAll('a'))
  bar.setAttribute('role', 'tablist')
  bar.setAttribute('aria-label', 'Files')
  const initial = tabs.findIndex((tab) => tab.hash === location.hash)
  const selected = atom(Math.max(0, initial), 'files.selected')
  const select = wrap((i: number) => selected.set(i))
  function openTab(index: number, fragment = tabs[index].hash.slice(1)) {
    select(index)
    history.replaceState(null, '', '#' + fragment)
    const reading = tabs[index].closest('.reading')!
    if (reading.getBoundingClientRect().top < 0) reading.scrollIntoView()
  }
  tabs.forEach((tab, i) => {
    const panel = document.getElementById(tab.hash.slice(1))!
    tab.setAttribute('role', 'tab')
    tab.setAttribute('aria-controls', panel.id)
    panel.setAttribute('role', 'tabpanel')
    panel.setAttribute('aria-labelledby', tab.id)
    panel.tabIndex = 0
    tab.onclick = (event) => {
      if (event.ctrlKey || event.metaKey || event.shiftKey || event.altKey)
        return
      event.preventDefault()
      openTab(i)
    }
    tab.onkeydown = (e) => {
      const keys: Record<string, number> = {
        ' ': i,
        Home: 0,
        End: tabs.length - 1,
        ArrowLeft: (i + tabs.length - 1) % tabs.length,
        ArrowRight: (i + 1) % tabs.length,
      }
      if (!Object.hasOwn(keys, e.key)) return
      e.preventDefault()
      openTab(keys[e.key])
      tabs[keys[e.key]].focus()
    }
    effect(() => {
      panel.hidden = selected() !== i
      tab.tabIndex = panel.hidden ? -1 : 0
      tab.setAttribute('aria-selected', String(!panel.hidden))
    }, 'files.' + panel.id)
  })
  function revealFragment() {
    const target = document.getElementById(location.hash.slice(1))
    const panel = target?.closest('.panel')
    if (!panel) return
    const index = tabs.findIndex(
      (tab) => tab.getAttribute('aria-controls') === panel.id,
    )
    if (index >= 0) {
      select(index)
      target?.scrollIntoView()
    }
  }
  revealFragment()
  window.addEventListener('hashchange', revealFragment)

  const sidebar = document.querySelector<HTMLElement>('.sandbox')!
  new ResizeObserver(([entry]) => {
    sidebar.style.setProperty(
      '--sidebar-height',
      entry.borderBoxSize[0].blockSize + 'px',
    )
  }).observe(sidebar)

  const svg = document.querySelector<SVGSVGElement>('#connector')
  if (!svg) return
  const live = document.querySelector<HTMLElement>('#live')!
  const links = Array.from(svg.querySelectorAll('g'))
  for (const jump of live.querySelectorAll<HTMLAnchorElement>('.jump')) {
    jump.onclick = (event) => {
      if (event.ctrlKey || event.metaKey || event.shiftKey || event.altKey)
        return
      event.preventDefault()
      const line = document.getElementById(jump.hash.slice(1))!
      openTab(0, line.id)
      line.focus({ preventScroll: true })
      line.scrollIntoView({ block: 'center' })
    }
  }
  function draw() {
    const bounds = svg!.getBoundingClientRect()
    if (!bounds.width) return
    for (const group of links) {
      const line = document.getElementById(group.dataset.id!)!
      const view = live.querySelector<HTMLElement>('.view')
      const label = Array.from(view?.querySelectorAll('code,dt') ?? []).find(
        (el) => el.textContent === group.dataset.target,
      )
      const row = label?.closest('.demo-row')
      const anchor =
        row?.nextElementSibling?.querySelector(
          '.demo-chain [data-current] b',
        ) ??
        label?.closest('dt')?.nextElementSibling ??
        row ??
        view?.querySelector('.demo-state, .demo-list, output') ??
        view
      group.style.display = 'none'
      if (!anchor || !line.offsetWidth) continue
      const a = line.getBoundingClientRect(),
        b = anchor.getBoundingClientRect()
      const x = a.left - bounds.left,
        y = a.top + a.height / 2 - bounds.top
      const end =
          (anchor.tagName === 'B'
            ? b.right
            : view!.getBoundingClientRect().right + 7) - bounds.left,
        height = b.top + b.height / 2 - bounds.top
      // A line in a far part of a long file has only its button.
      if (a.bottom < 0 || a.top > innerHeight || Math.abs(height - y) > 600)
        continue
      const gap = end - x
      group
        .querySelector('path')!
        .setAttribute(
          'd',
          `M${x} ${y} C${x + gap * 0.67} ${y}, ${x + gap * 0.25} ${height}, ${end} ${height}`,
        )
      const dot = group.querySelector('circle')!
      dot.setAttribute('cx', String(end))
      dot.setAttribute('cy', String(height))
      group.style.display = ''
    }
  }
  const resize = new ResizeObserver(draw)
  window.addEventListener('scroll', draw, { passive: true })
  for (const el of document.querySelectorAll('.page, .reading, #live, .hit'))
    resize.observe(el)
  new MutationObserver(draw).observe(live, {
    subtree: true,
    childList: true,
    attributes: true,
    characterData: true,
  })
  document.fonts.ready.then(draw)
})
