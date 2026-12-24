import {
  action,
  atom,
  computed,
  context,
  notify,
  withParams,
} from '@reatom/core'
import { describe, test, beforeEach, afterEach, expect, vi } from '../test/test'

import {
  reatomPane,
  reatomPaneFolder,
  reatomPaneTab,
  reatomPaneSeparator,
} from './core'
import { withBinding } from './bindings'
import { withButton, withBlade } from './blades'
import type { SliderBladeApi } from 'tweakpane'
import {
  withButtonGrid,
  withCubicBezier,
  type CubicBezierValue,
} from './essentials'
import { CubicBezier } from '@tweakpane/plugin-essentials'
import { hotWrap } from '../hot-wrap/hot-wrap'

let container: HTMLDivElement

beforeEach(() => {
  container = document.createElement('div')
  document.body.appendChild(container)
})

afterEach(() => {
  container.remove()
})

describe('reatomPane', () => {
  test('creates a pane with name', () => {
    const pane = reatomPane({ name: 'test', container })
    expect(pane.name).toBe('tweakpane.pane.test')
  })

  test('returns pane instance when subscribed', () => {
    const pane = reatomPane({ name: 'test', container })
    hotWrap(pane)
    const paneInstance = pane()

    expect(paneInstance).toBeDefined()
    expect(paneInstance.registerPlugin).toBeDefined()
    expect(paneInstance.dispose).toBeDefined()
    expect(paneInstance.children).toEqual([])
  })

  test('pane element is in the DOM', () => {
    const pane = reatomPane({ name: 'test', container })
    hotWrap(pane)
    const paneInstance = pane()
    expect(paneInstance.element).toBeInTheDocument()
    expect(paneInstance.element.parentElement).toBe(container)
  })

  test('disposes pane on unsubscribe', () => {
    const pane = reatomPane({ name: 'test', container })
    const unsub = pane.subscribe()
    const paneInstance = pane()
    expect(paneInstance).toBeDefined()
    // Unsubscribe should not throw
    expect(() => unsub()).not.toThrow()
  })
})

describe('reatomPaneFolder', () => {
  test('creates folder with title', () => {
    const pane = reatomPane({ name: 'main', container })
    const folder = reatomPaneFolder({ title: 'Settings' }, pane)

    hotWrap(pane)
    expect(folder.name).toBe('tweakpane.pane.main.Settings')
    expect(folder()).toBeDefined()
  })

  test('folder element is in the DOM', () => {
    const pane = reatomPane({ name: 'main', container })
    const folder = reatomPaneFolder({ title: 'Settings' }, pane)

    hotWrap(pane)
    hotWrap(folder)
    const folderInstance = folder()
    expect(folderInstance.element).toBeInTheDocument()
    expect(folderInstance.element.parentElement).toBeDefined()
  })
})

describe('reatomPaneTab', () => {
  test('creates tabs from string array', () => {
    const pane = reatomPane({ name: 'main', container })
    const tabs = reatomPaneTab(['General', 'Advanced'], pane)

    hotWrap(pane)
    expect(tabs.pages).toHaveLength(2)
    expect(tabs()).toBeDefined()
  })

  test('tab element is in the DOM', () => {
    const pane = reatomPane({ name: 'main', container })
    const tabs = reatomPaneTab(['General', 'Advanced'], pane)

    hotWrap(pane)
    hotWrap(tabs)
    const tabsInstance = tabs()
    expect(tabsInstance.element).toBeInTheDocument()
    expect(tabsInstance.element.parentElement).toBeDefined()
  })
})

describe('withBinding', () => {
  test('extends atom with binding property', () => {
    const pane = reatomPane({ name: 'test', container })
    const value = atom(0.5, 'value').extend(
      withBinding({ label: 'Value' }, pane),
    )

    expect(value.binding).toBeDefined()
    expect(value.binding.name).toBe('tweakpane.pane.test.value.binding')
  })

  test('binding creates control when subscribed', () => {
    const pane = reatomPane({ name: 'test', container })
    const value = atom(0.5, 'value').extend(
      withBinding({ label: 'Value' }, pane),
    )

    hotWrap(value)
    expect(pane()).toBeDefined()
    expect(value.binding()).toBeDefined()
  })

  test('binding control is in the DOM', () => {
    const pane = reatomPane({ name: 'test', container })
    const value = atom(0.5, 'value').extend(
      withBinding({ label: 'Value' }, pane),
    )

    hotWrap(pane)
    hotWrap(value.binding)
    const bindingInstance = value.binding()
    expect(bindingInstance.element).toBeInTheDocument()
    expect(bindingInstance.element.parentElement).toBeDefined()
  })

  test('atom value can be retrieved while bound', () => {
    const pane = reatomPane({ name: 'test', container })
    const value = atom(42, 'value').extend(withBinding({ label: 'Num' }, pane))

    hotWrap(value)
    expect(value()).toBe(42)
  })
})

describe('withBinding lifecycle', () => {
  test('a set without a connection creates no pane', () => {
    const pane = reatomPane({ name: 'test', container })
    const value = atom(1, 'value').extend(withBinding({ label: 'V' }, pane))

    value.set(2)
    notify()
    expect(container.children).toHaveLength(0)

    const unsubscribe = value.subscribe()
    notify()
    expect(container.children).toHaveLength(1)
    unsubscribe()
    notify()
    value.set(3)
    notify()
    expect(container.children).toHaveLength(0)
  })

  test('a monitor shows a computed', () => {
    const pane = reatomPane({ name: 'test', container })
    const count = atom(1, 'count')
    const text = computed(() => `count ${count()}`, 'text').extend(
      withBinding({ label: 'T', readonly: true }, pane),
    )
    hotWrap(text)
    notify()
    const input = container.querySelector('input')!
    expect(input.value).toContain('count 1')

    count.set(2)
    notify()
    expect(input.value).toContain('count 2')
  })

  test('takes only a target that fits the control', () => {
    const pane = reatomPane({ name: 'test', container })
    const text = atom(1, 'text').extend(
      withParams((value: string) => Number(value.trim())),
    )
    const count = computed(() => 1, 'count')
    // @ts-expect-error The control gives a number, and the atom takes a string.
    ;() => text.extend(withBinding({ label: 'T' }, pane))
    // @ts-expect-error Only a monitor can show a computed.
    ;() => count.extend(withBinding({ label: 'C' }, pane))
    text.extend(withBinding({ readonly: true }, pane))

    const save = vi.fn()
    expect(() =>
      withBinding({ readonly: true }, pane)(action(save, 'save')),
    ).toThrow('an atom expected')
    expect(save).not.toHaveBeenCalled()
  })

  test('an update in one context keeps an edit in another one', () => {
    const pane = reatomPane({ name: 'test', container })
    const value = atom(1, 'value').extend(withBinding({ label: 'V' }, pane))
    const [first, second] = [context.start(), context.start()]
    const start = () => {
      value.subscribe()
      notify()
    }
    first.run(start)
    second.run(start)
    const input = container.querySelectorAll('input')[1]!
    first.run(() =>
      value.binding().on('change', () => {
        input.value = '7'
        input.dispatchEvent(new Event('change', { bubbles: true }))
      }),
    )

    first.run(() => {
      value.set(3)
      notify()
    })

    expect([first.run(value), second.run(value)]).toEqual([3, 7])
  })

  test('the control follows the atom', () => {
    const pane = reatomPane({ name: 'test', container })
    const value = atom('a', 'value').extend(withBinding({ label: 'V' }, pane))
    hotWrap(value)
    notify()

    value.set('b')
    notify()
    expect(container.querySelector('input')!.value).toBe('b')
  })

  test('an edit of an object makes a new state and keeps the old one', () => {
    const pane = reatomPane({ name: 'test', container })
    const point = atom({ x: 1, y: 2 }, 'point').extend(
      withBinding({ label: 'P' }, pane),
    )
    hotWrap(point)
    notify()
    const before = point()

    const edit = (value: string) => {
      const input = container.querySelector('input')!
      input.value = value
      input.dispatchEvent(new Event('change', { bubbles: true }))
      notify()
    }
    edit('9')
    expect(point()).toEqual({ x: 9, y: 2 })
    expect(before).toEqual({ x: 1, y: 2 })

    const next = { x: 5, y: 6 }
    point.set(next)
    notify()
    expect(point()).toBe(next)
    expect(container.querySelector('input')!.value).toBe('5.00')
    edit('7')
    expect(point()).toEqual({ x: 7, y: 6 })
  })

  test('a page of a tab can be used again', () => {
    const pane = reatomPane({ name: 'test', container })
    const tabs = reatomPaneTab(['A', 'B'], pane)
    hotWrap(tabs)
    const value = atom(1, 'value').extend(
      withBinding({ label: 'V' }, tabs.pages[0]!),
    )

    for (let round = 0; round < 2; round++) {
      const unsubscribe = value.subscribe()
      notify()
      expect(container.querySelectorAll('input')).toHaveLength(1)
      unsubscribe()
      notify()
      expect(container.querySelectorAll('input')).toHaveLength(0)
      expect(tabs().pages).toHaveLength(2)
    }
  })
})

describe('withButton', () => {
  test('extends action with button property', () => {
    const pane = reatomPane({ name: 'test', container })
    const doThing = action(() => {}, 'doThing').extend(
      withButton({ title: 'Do Thing' }, pane),
    )

    expect(doThing.button).toBeDefined()
    expect(doThing.button.name).toBe('tweakpane.pane.test.doThing.button')
  })

  test('button creates control when subscribed', () => {
    const pane = reatomPane({ name: 'test', container })
    const doThing = action(() => {}, 'doThing').extend(
      withButton({ title: 'Do Thing' }, pane),
    )

    hotWrap(doThing.button)
    expect(doThing.button()).toBeDefined()
  })

  test('button element is in the DOM', () => {
    const pane = reatomPane({ name: 'test', container })
    const doThing = action(() => {}, 'doThing').extend(
      withButton({ title: 'Do Thing' }, pane),
    )

    hotWrap(pane)
    hotWrap(doThing.button)
    const buttonInstance = doThing.button()
    expect(buttonInstance.element).toBeInTheDocument()
    expect(buttonInstance.element.parentElement).toBeDefined()
  })

  test('a click calls the action without parameters', () => {
    const pane = reatomPane({ name: 'test', container })
    const params = vi.fn()
    const press = action((id?: string) => params(id), 'press').extend(
      withButton({ title: 'Press' }, pane),
    )
    hotWrap(press.button)

    press.button().element.querySelector('button')!.click()
    expect(params.mock.calls).toEqual([[undefined]])

    const add = action((value: number) => value, 'add')
    // @ts-expect-error A button has no value for the parameter.
    add.extend(withButton({ title: 'Add' }, pane))
  })

  test('action can be called while button is subscribed', () => {
    const pane = reatomPane({ name: 'test', container })
    let called = false
    const doThing = action(() => {
      called = true
    }, 'doThing').extend(withButton({ title: 'Click Me' }, pane))

    hotWrap(doThing.button)
    doThing()
    expect(called).toBe(true)
  })
})

describe('reatomPaneSeparator', () => {
  test('creates separator with correct name', () => {
    const pane = reatomPane({ name: 'test', container })
    const separator = reatomPaneSeparator({}, pane)

    expect(separator.name).toBe('tweakpane.pane.test.separator')
  })

  test('separator creates blade when subscribed', () => {
    const pane = reatomPane({ name: 'test', container })
    const separator = reatomPaneSeparator({}, pane)

    hotWrap(pane)
    hotWrap(separator)
    expect(separator()).toBeDefined()
    expect(separator().dispose).toBeDefined()
  })

  test('separator element is in the DOM', () => {
    const pane = reatomPane({ name: 'test', container })
    const separator = reatomPaneSeparator({}, pane)

    hotWrap(pane)
    hotWrap(separator)
    const separatorInstance = separator()
    expect(separatorInstance.element).toBeInTheDocument()
    expect(separatorInstance.element.parentElement).toBeDefined()
  })
})

describe('withBlade', () => {
  test('extends atom with blade property', () => {
    const pane = reatomPane({ name: 'test', container })
    const value = atom(50, 'value').extend(
      withBlade({ view: 'slider', min: 0, max: 100 }, pane),
    )

    expect(value.blade).toBeDefined()
    expect(value.blade.name).toBe('tweakpane.pane.test.value.blade')
  })

  test('blade creates control when subscribed', () => {
    const pane = reatomPane({ name: 'test', container })
    const value = atom(50, 'value').extend(
      withBlade({ view: 'slider', min: 0, max: 100 }, pane),
    )

    hotWrap(value)
    expect(pane()).toBeDefined()
    expect(value.blade()).toBeDefined()
  })

  test('blade element is in the DOM', () => {
    const pane = reatomPane({ name: 'test', container })
    const value = atom(50, 'value').extend(
      withBlade({ view: 'slider', min: 0, max: 100 }, pane),
    )

    hotWrap(pane)
    hotWrap(value.blade)
    const bladeInstance = value.blade()
    expect(bladeInstance.element).toBeInTheDocument()
    expect(bladeInstance.element.parentElement).toBeDefined()
  })

  test('a slider starts at the atom, follows it and writes to it', () => {
    const pane = reatomPane({ name: 'test', container })
    const value = atom(50, 'value').extend(
      withBlade<SliderBladeApi>({ view: 'slider', min: 0, max: 100 }, pane),
    )
    hotWrap(value)
    notify()
    expect(value.blade().value).toBe(50)

    value.set(70)
    notify()
    expect(value.blade().value).toBe(70)

    value.blade().value = 30
    expect(value()).toBe(30)
  })

  test('a converter of the atom runs once for each set', () => {
    const pane = reatomPane({ name: 'test', container })
    const bound = atom(1, 'bound')
      .extend(withParams((value: number) => value * 2))
      .extend(withBinding<number>({ label: 'B' }, pane))
    const slider = atom(1, 'slider')
      .extend(withParams((value: number) => value * 2))
      .extend(
        withBlade<SliderBladeApi>({ view: 'slider', min: 0, max: 100 }, pane),
      )
    hotWrap(bound)
    hotWrap(slider)
    notify()

    bound.set(3)
    slider.set(3)
    notify()

    expect([bound(), slider(), slider.blade().value]).toEqual([6, 6, 6])
  })

  test('extends action with blade property', () => {
    const pane = reatomPane({ name: 'test', container })
    const doAction = action(() => {}, 'doAction').extend(
      withBlade({ view: 'button', title: 'Click' }, pane),
    )

    expect(doAction.blade).toBeDefined()
    expect(doAction.blade.name).toBe('tweakpane.pane.test.doAction.blade')
  })
})

describe('withButtonGrid', () => {
  test('calls the action only on a click, with the cell', () => {
    const pane = reatomPane({ name: 'test', container })
    const calls: unknown[] = []
    const move = action((event: { index: [number, number] }) => {
      calls.push(event.index)
    }, 'move').extend(
      withButtonGrid(
        { size: [2, 1], cells: (x) => ({ title: `${x}` }), label: 'Move' },
        pane,
      ),
    )
    hotWrap(move.blade)
    notify()
    expect(calls).toEqual([])

    const buttons = container.querySelectorAll('button')
    buttons[buttons.length - 1]!.click()
    expect(calls).toEqual([[1, 0]])
  })
})

describe('withCubicBezier', () => {
  test('keeps the control points in the atom', () => {
    const pane = reatomPane({ name: 'test', container })
    const ease = atom<CubicBezierValue>([0.1, 0.2, 0.3, 0.4], 'ease').extend(
      withCubicBezier({ label: 'Ease' }, pane),
    )
    hotWrap(ease)
    notify()
    expect(ease.blade().value.toObject()).toEqual([0.1, 0.2, 0.3, 0.4])

    ease.blade().value = new CubicBezier(0.2, 0.3, 0.4, 0.5)
    expect(ease()).toEqual([0.2, 0.3, 0.4, 0.5])

    ease.set([0, 0, 1, 1])
    notify()
    expect(ease.blade().value.toObject()).toEqual([0, 0, 1, 1])
  })
})
