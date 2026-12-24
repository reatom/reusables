import { atom, bind, context, memoKey, named } from '@reatom/core'

export const reatomHtmlRef = <Element extends HTMLElement = HTMLElement>(
  name: string = named('htmlRef'),
) => {
  const target = atom<Element | null>(null, name)
  const setRef = (element: Element | null): void => {
    target.set(element)
  }
  const htmlRef = target.extend(() => ({ ref: setRef }))
  const refKey = named(`${target.name}._ref`)

  // Spreading an atom outside a frame must not invoke the getter.
  Object.defineProperty(htmlRef, 'ref', {
    enumerable: false,
    get: () => memoKey(refKey, () => bind(setRef, context())),
  })

  return htmlRef
}
