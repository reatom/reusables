import { action, atom, reatomEnum, wrap } from '@reatom/core'
import { reatomComponent } from '@reatom/react'

import { defineDemo } from '../../site/demo'
import { withInstance } from './with-instance'

const drawCircle = (color: string) =>
  new Blob(
    [
      `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 2 2"><circle cx="1" cy="1" r="1" fill="${color}"/></svg>`,
    ],
    { type: 'image/svg+xml' },
  )

export default defineDemo({
  hint: 'Press another color: the image gets a new URL and the old one is revoked.',
  usage: `const color = atom('teal', 'color').extend(
  withInstance(
    (color) => URL.createObjectURL(drawCircle(color())),
    (url) => URL.revokeObjectURL(url),
  ),
)

const Picture = reatomComponent(() => <img src={color.instance()} />)`,
  setup: () => {
    const urls = atom<Array<{ url: string; live: boolean }>>([], 'urls')
    const createUrl = action((color: string) => {
      const url = URL.createObjectURL(drawCircle(color))
      urls.set((list) => [...list, { url, live: true }])
      return url
    }, 'createUrl')
    const revokeUrl = action((url: string) => {
      URL.revokeObjectURL(url)
      urls.set((list) =>
        list.map((item) => (item.url === url ? { url, live: false } : item)),
      )
    }, 'revokeUrl')

    const color = reatomEnum(['teal', 'orange', 'violet'], 'color').extend(
      withInstance((color) => createUrl(color()), revokeUrl),
    )

    const Picture = reatomComponent<{ size: number }>(
      ({ size }) => (
        <img
          src={color.instance()}
          alt={`${color()} circle`}
          width={size}
          height={size}
        />
      ),
      'Picture',
    )

    const View = reatomComponent(
      () => (
        <div className="demo-stack">
          <div className="demo-row">
            <Picture size={56} />
            <div className="demo-row" role="group" aria-label="Color">
              {Object.values(color.enum).map((name) => (
                <button
                  key={name}
                  type="button"
                  aria-pressed={color() === name}
                  data-primary={color() === name || undefined}
                  onClick={wrap(() => color.set(name))}
                >
                  {name}
                </button>
              ))}
            </div>
          </div>
          <ul className="demo-list" aria-label="Image URLs">
            {urls()
              .slice(-3)
              .map(({ url, live }) => (
                <li key={url}>
                  <code>blob:…{url.slice(-6)}</code>{' '}
                  {live ? <b>in use</b> : 'revoked'}
                </li>
              ))}
          </ul>
        </div>
      ),
      'WithInstanceView',
    )

    const Row = reatomComponent(
      () => (
        <div className="demo-row">
          <button
            type="button"
            onClick={wrap(() => {
              const names = Object.values(color.enum)
              color.set(
                (name) => names[(names.indexOf(name) + 1) % names.length]!,
              )
            })}
          >
            Next color
          </button>
          <Picture size={24} />
          <output>…{urls().at(-1)?.url.slice(-6)}</output>
        </div>
      ),
      'WithInstanceRow',
    )

    return {
      View,
      Row,
      trace: [color, color.instance, revokeUrl],
      source: [
        {
          text: 'reatomInstance(() => create(target), dispose)',
          target: color.instance,
        },
      ],
    }
  },
})
