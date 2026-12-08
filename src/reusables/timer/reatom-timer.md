# reatomTimer

A countdown atom with pause, progress and wall-clock accounting. It holds the
ms left to the end and ticks once per interval. Every reading comes from
`Date.now()`, so a late tick, a pause or a suspended tab never makes the timer
drift.

The successor of v3's `reatomTimer` from `@reatom/timer`.

## `reatomTimer(options?)`

### Parameters

`options` is a name, or an object:

| Option              | Type      | Default       | Description                                |
| ------------------- | --------- | ------------- | ------------------------------------------ |
| `name`              | `string`  | `'timerAtom'` | Prefix for the atoms and actions inside    |
| `interval`          | `number`  | `1000`        | Tick interval, ms                          |
| `progressPrecision` | `number`  | `2`           | Digits `progress` is rounded to            |
| `resetProgress`     | `boolean` | `true`        | Whether `stop()` sets `progress` back to 0 |

### Returns

The atom itself reads the ms left, `0` when idle or finished. It carries:

| Property   | Type                                                         | Description                                                                                                                                                        |
| ---------- | ------------------------------------------------------------ | ------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| `start`    | `Action<[delay: number, passed?: number], Promise<boolean>>` | Starts a run of `delay` ms, `passed` ms of it already gone. Resolves `true` when the run reaches its end, `false` when a `stop()` or another `start()` cuts it off |
| `stop`     | `Action<[], void>`                                           | Ends the run under way                                                                                                                                             |
| `paused`   | `BooleanAtom`                                                | Pauses and resumes the run: `paused.setTrue()`, `paused.toggle()`                                                                                                  |
| `pauseAt`  | `Action<[at: number], void>`                                 | Pauses as of an earlier `Date.now()`: the timer reads what it read then                                                                                            |
| `retime`   | `Action<[delay: number], void>`                              | Gives the run under way a new `delay`, measured from its start. Time already gone stays gone                                                                       |
| `progress` | `AtomLike<number>`                                           | From 0 to 1, in interval steps                                                                                                                                     |
| `interval` | `Atom<number>`                                               | The tick interval, ms. Can change mid-run                                                                                                                          |
| `passed`   | `() => number`                                               | ms the run under way has gone, its pauses left out                                                                                                                 |
| `dueAt`    | `() => number`                                               | When the last run that reached its end was due to end                                                                                                              |

`start` throws when `delay` is shorter than one interval, or when `passed`
is greater than `delay`.

### Example

```ts
import { effect } from '@reatom/core'
import { reatomTimer } from '#reatom/factory/reatom-timer'

const rest = reatomTimer('rest')

effect(() => {
  console.log(Math.ceil(rest() / 1000), rest.progress())
})

const done = await rest.start(90_000)
if (done) console.log('Back to work')
```

### Pausing at the moment of a press

A handler can run a little after the press that caused it, for example after
an animation or a confirmation. `pauseAt` stops the clock at the press itself:

```ts
const pressedAt = Date.now()
await confirm('Finish the workout?')
timer.pauseAt(pressedAt)
```

### Changing the length of a run

`retime` keeps the time already gone and moves the end:

```ts
void hold.start(30_000)
// 10 s later the user picks a minute instead
hold.retime(60_000) // 50 s left, progress at 1/6
```

### Chaining runs when timers are suspended

JS timers stop while a tab is in the background or a mobile app is
suspended. A run that ended meanwhile ends late, when timers come back. Start
the next run from `dueAt()`, not from now, and no time is lost:

```ts
const work = reatomTimer('work')
const rest = reatomTimer('rest')

if (await work.start(40_000)) {
  void rest.start(20_000, Date.now() - work.dueAt())
}
```

If the gap is already longer than the whole next run, skip it rather than
call `start` with `passed > delay`.

### Coming from v3

- `start` takes ms. v3's default `delayMultiplier: 1000` is gone; multiply
  seconds by 1000.
- The end of a run is the `true` that `start` resolves to.
