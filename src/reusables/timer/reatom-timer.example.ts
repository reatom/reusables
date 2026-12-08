import { effect, wrap } from '@reatom/core'

import { reatomTimer } from './reatom-timer'

// --- A rest countdown ---

const rest = reatomTimer('rest')

effect(() => {
  console.log(`${Math.ceil(rest() / 1000)} s left`, rest.progress())
})

const done = await wrap(rest.start(90_000))
console.log(done ? 'Back to work' : 'Rest cut short')

// --- Pause, resume, stop ---

void rest.start(60_000)
rest.paused.setTrue() // the clock stands still
rest.paused.setFalse() // and goes on from where it stood
rest.stop() // the start promise resolves false

// --- Intervals: 40 s of work, 20 s of rest, without losing time ---

const work = reatomTimer('work')
const pause = reatomTimer('pause')

for (let round = 1; round <= 8; round++) {
  if (!(await wrap(work.start(40_000)))) break
  // `dueAt` is when the work ended, even if timers were suspended through it.
  const late = Date.now() - work.dueAt()
  if (late < 20_000 && !(await wrap(pause.start(20_000, late)))) break
}

// --- Changing a run's length on the go ---

const hold = reatomTimer('hold')
void hold.start(30_000)
hold.retime(60_000) // the time gone stays, the end moves
console.log(hold.passed()) // ms gone so far
