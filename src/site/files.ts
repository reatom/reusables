import { atom, context, effect, wrap } from '@reatom/core'

context.start(() => {
  const tabs = Array.from(
    document.querySelectorAll<HTMLButtonElement>('[role=tab]'),
  )
  const selected = atom(0, 'files.selected')
  const select = wrap((i: number) => selected.set(i))
  function openTab(
    index: number,
    fragment = tabs[index].getAttribute('aria-controls')!,
  ) {
    select(index)
    history.replaceState(null, '', '#' + fragment)
  }
  tabs.forEach((tab, i) => {
    const panel = document.getElementById(tab.getAttribute('aria-controls')!)!
    panel.setAttribute('role', 'tabpanel')
    panel.setAttribute('aria-labelledby', tab.id)
    panel.tabIndex = 0
    tab.onclick = () => openTab(i)
    tab.onkeydown = (e) => {
      const keys: Record<string, number> = {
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

  const svg = document.querySelector<SVGSVGElement>('#connector')
  if (!svg) return
  const live = document.querySelector<HTMLElement>('#live')!
  const links = Array.from(svg.querySelectorAll('g'))
  for (const group of links) {
    const jump = document.createElement('button')
    jump.className = 'jump'
    jump.textContent = 'Line ' + group.dataset.line
    jump.title = group.dataset.target!
    jump.onclick = () => {
      openTab(0, group.dataset.id!)
      const line = document.getElementById(group.dataset.id!)!
      line.focus({ preventScroll: true })
      line.scrollIntoView({ block: 'center' })
    }
    live.querySelector('.interactive .sectionbar')!.append(jump)
  }
  function draw() {
    const bounds = svg!.getBoundingClientRect()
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
      if (!anchor || !line.offsetWidth || !bounds.width) continue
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
      if (Math.abs(height - y) > 600) continue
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
