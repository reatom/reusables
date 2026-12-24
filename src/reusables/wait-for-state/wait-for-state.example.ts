import { atom } from '@reatom/core'
import { waitForState } from './wait-for-state'

export const status = atom('idle', 'status')

export const waitForSave = () =>
  waitForState('the note to save', () => {
    const current = status()
    if (current !== 'saved') throw new Error('Status is ' + current)
    return current
  })
