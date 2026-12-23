import { context, top } from '@reatom/core'
import { reatomComponent, reatomContext } from '@reatom/react'
import { createRoot } from 'react-dom/client'
import type { Demo, DemoInstance } from './demo'
import { record } from './trace'

const demos = import.meta.glob<Demo>('/src/reusables/**/*.demo.tsx', {
  import: 'default',
})

function makeView(instance: DemoInstance) {
  const { View, time, trace } = instance
  const { begin, recent, updates } = record(instance)
  const lanes = [
    { label: 'With the item', targets: time?.with ?? [] },
    { label: 'Without the item', targets: time?.without ?? [] },
  ].filter(({ targets }) => targets.length)
  const Timeline = reatomComponent(() => {
    const targets = lanes.flatMap((lane) => lane.targets)
    const events = updates().filter(({ target }) => targets.includes(target))
    if (!events.length) return null

    const start = events[0].at
    const span = Math.max(1000, events.at(-1)!.at - start)
    return (
      <section className="events">
        <h3>Time</h3>
        {lanes.map(({ label, targets }) => (
          <div key={label}>
            {lanes.length > 1 && <h4>{label}</h4>}
            {targets.map((target) => (
              <div className="lane" key={target.name}>
                <code title={target.name}>{target.name}</code>
                <div className="track">
                  {events
                    .filter((update) => update.target === target)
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
    () =>
      recent().length > 0 && (
        <section className="events">
          <h3>Updates</h3>
          <div role="log" aria-label="Recent updates">
            {recent().map(({ target, cause, id, value }) => (
              <div className="entry" key={id} data-value={target.name}>
                <span>{String(id).padStart(2, '0')}</span>
                <code title={cause}>{cause}</code>
                <span>{value && '→'}</span>
                <code title={value}>{value}</code>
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
        <div
          className="view"
          onPointerDownCapture={begin}
          onKeyDownCapture={begin}
          onClickCapture={begin}
        >
          <View />
        </div>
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
      Component: makeView(instance),
    }
  })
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
