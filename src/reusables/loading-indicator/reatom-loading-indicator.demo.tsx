import { action, computed, sleep, withAsync, wrap } from '@reatom/core'
import { reatomComponent } from '@reatom/react'
import { defineDemo } from '../../site/demo'
import { reatomLoadingIndicator } from './reatom-loading-indicator'

export default defineDemo({
  hint: 'Compare a quick request with a slow one. Start another while the indicator is visible.',
  usage: `const loading = computed(() => request.pending() > 0, 'loading')
const shown = reatomLoadingIndicator(loading, {
  delayMs: 300,
  minVisibleMs: 800,
})`,
  setup: () => {
    const request = action(async (ms: number) => {
      await wrap(sleep(ms))
    }, 'request').extend(withAsync())
    const loading = computed(() => request.pending() > 0, 'loading')
    const shown = reatomLoadingIndicator(loading, { name: 'shown' })
    const View = reatomComponent(
      () => (
        <div className="demo-stack">
          <div className="demo-row">
            <button type="button" onClick={wrap(() => request(100))}>
              Quick · 100 ms
            </button>
            <button
              type="button"
              data-primary
              onClick={wrap(() => request(700))}
            >
              Slow · 700 ms
            </button>
          </div>
          <div className="demo-row">
            <span>Requests in progress</span>
            <output>{request.pending()}</output>
          </div>
          <div className="demo-row">
            <span>Indicator</span>
            <output>{shown() ? 'Loading…' : 'Hidden'}</output>
          </div>
        </div>
      ),
      'LoadingView',
    )
    return {
      View,
      trace: [loading, shown],
      time: { with: [shown], without: [loading] },
      source: [{ text: 'shown.set(true)', target: shown }],
    }
  },
})
