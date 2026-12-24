import { atom } from '@reatom/core'
import { reatomLoadingIndicator } from './reatom-loading-indicator'

export const loading = atom(false, 'loading')
export const showSpinner = reatomLoadingIndicator(loading, {
  delayMs: 300,
  minVisibleMs: 800,
})
