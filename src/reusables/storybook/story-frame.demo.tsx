import {
  action,
  atom,
  context,
  mock,
  noop,
  withConnectHook,
  wrap,
} from '@reatom/core'
import { reatomComponent, reatomContext } from '@reatom/react'
import { memo } from 'react'

import { defineDemo } from '../../site/demo'
import { getActiveStoryFrame, setActiveStoryFrame } from './story-frame'

export default defineDemo({
  hint: 'Press Like in a story, then open the other story. It starts from 0.',
  usage: `beforeEach: () => {
  setActiveStoryFrame(context.start())
  return () => setActiveStoryFrame(null)
}

// in the decorator
<reatomContext.Provider value={getActiveStoryFrame()}>`,
  setup: () => {
    const user = atom('nobody', 'user')
    const likes = atom(0, 'likes')
    const stories = ['guest', 'member']

    const Story = reatomComponent(
      () => (
        <>
          <span>
            user: <b>{user()}</b>
          </span>
          <button
            type="button"
            onClick={wrap(() => likes.set((count) => count + 1))}
          >
            Like
          </button>
          <output className="demo-value">{likes()}</output>
        </>
      ),
      'Story',
    )

    // `.storybook/preview.tsx`: the hook and the decorator.
    const beforeEach = (name: string) => {
      const frame = context.start()
      setActiveStoryFrame(frame)
      frame.run(() => mock(user, () => name))
      return () => setActiveStoryFrame(null)
    }
    // `memo`: a decorator renders once for each story.
    const Decorator = memo(() => (
      <reatomContext.Provider value={getActiveStoryFrame()}>
        <Story />
      </reatomContext.Provider>
    ))

    // Storybook: it runs the cleanup, then the hook, then the decorator.
    const closed = { name: '', run: 0, cleanup: noop }
    const story = atom(closed, 'story')
    const openStory = action((name: string) => {
      story().cleanup()
      const cleanup = beforeEach(name)
      story.set(({ run }) => ({ name, run: run + 1, cleanup }))
    }, 'openStory')
    story.extend(
      withConnectHook(() => {
        openStory(stories[0]!)
        return () => {
          story().cleanup()
          story.set(closed)
        }
      }),
    )

    const View = reatomComponent(() => {
      const { name, run } = story()
      return (
        <div className="demo-stack">
          <div className="demo-row" role="group" aria-label="Stories">
            <span>Storybook (fake)</span>
            {stories.map((item) => (
              <button
                key={item}
                type="button"
                aria-pressed={item === name}
                data-primary={item === name || undefined}
                onClick={wrap(() => openStory(item))}
              >
                {item}
              </button>
            ))}
          </div>
          <div className="demo-row">{run > 0 && <Decorator key={run} />}</div>
          <dl className="demo-state">
            <dt>
              <code>likes()</code> outside the story
            </dt>
            <dd>
              <output>{likes()}</output>
            </dd>
          </dl>
        </div>
      )
    }, 'StoryFrameView')

    return {
      View,
      trace: [story, user, likes],
      source: [{ text: 'activeStoryFrame = frame', target: story }],
    }
  },
})
