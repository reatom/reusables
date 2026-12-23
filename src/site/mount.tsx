import { context, top } from '@reatom/core'
import { reatomComponent, reatomContext } from '@reatom/react'
import { createRoot } from 'react-dom/client'
import type { Demo, DemoInstance } from './demo'
import { record } from './trace'

const demos = import.meta.glob<Demo>('/src/reusables/**/*.demo.tsx', {
  import: 'default',
})

function makeView(instance: DemoInstance) {
  const { View, time, trace, source = [] } = instance
  const { recent, updates } = record(instance)
  const lanes = time
    ? [
        ...time.with.map((target) => ({ target, label: 'With' })),
        ...(time.without ?? []).map((target) => ({ target, label: 'Without' })),
      ]
    : []
  // A demo can render a value without printing its atom name. Give each
  // unmatched source line a stable destination without reading the atom.
  const Values = reatomComponent(
    () => (
      <>
        {source.map(({ target }, index) => (
          <div
            className="source-value"
            data-join={index}
            data-name={target.name}
            key={index}
          >
            <code>{target.name}</code>
            <output>
              {updates().findLast((update) => update.target === target)
                ?.value ?? '—'}
            </output>
          </div>
        ))}
      </>
    ),
    'SourceValues',
  )
  const Timeline = reatomComponent(() => {
    const events = updates().filter((u) =>
      lanes.some((l) => l.target === u.target),
    )
    const start = events[0]?.at ?? 0
    const span = Math.max(1000, (events.at(-1)?.at ?? 0) - start)
    return (
      <section className="events">
        <h3>Time</h3>
        <p className="demo-note">
          Each dot marks an update from the same input.
        </p>
        {lanes.map(({ target, label }, index) => (
          <div className="lane" key={index}>
            <span>
              {label} <code>{target.name}</code>
            </span>
            <div className="track">
              {events
                .filter((u) => u.target === target)
                .map(({ at, value, id }) => (
                  <i
                    key={id}
                    style={{ left: ((at - start) * 100) / span + '%' }}
                    title={Math.round(at - start) + ' ms · ' + value}
                  >
                    <span className="sr">
                      {Math.round(at - start)} ms, {value}
                    </span>
                  </i>
                ))}
            </div>
          </div>
        ))}
        <div className="axis">
          <span>0 ms</span>
          <span>{Math.round(span)} ms</span>
        </div>
      </section>
    )
  }, 'Timeline')
  const Log = reatomComponent(
    () => (
      <section className="events">
        <h3>Updates</h3>
        <div role="log" aria-label="Recent updates">
          {!recent().length && <p className="demo-note">No updates yet.</p>}
          {recent().map(({ target, cause, id, value }) => (
            <div className="entry" key={id} data-value={target.name}>
              <span>{String(id).padStart(2, '0')}</span>
              <code>{cause}</code>
              <span>→</span>
              <code>{value}</code>
            </div>
          ))}
        </div>
      </section>
    ),
    'Updates',
  )
  return function Live() {
    return (
      <>
        <div className="view">
          <View />
        </div>
        {source.length > 0 && <Values />}
        {time && <Timeline />}
        {trace.length > 0 && <Log />}
      </>
    )
  }
}

export async function mount(host: HTMLElement) {
  const demo = await demos[host.dataset.demo!]()
  const { frame, Component } = context.start(() => {
    const instance = demo.setup()
    return {
      frame: top(),
      Component: host.classList.contains('compact')
        ? instance.Row
        : makeView(instance),
    }
  })
  if (!Component) throw new Error('Missing demo row: ' + host.dataset.demo)
  const live = host.closest('#live')
  if (live) {
    live.querySelector<HTMLElement>('.fallback')!.hidden = true
    live.querySelector<HTMLElement>('.interactive')!.hidden = false
  }
  createRoot(host).render(
    <reatomContext.Provider value={frame}>
      <Component />
    </reatomContext.Provider>,
  )
}
