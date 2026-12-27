# Reatom Reusables films

Sources of the films on the [Reatom Reusables site](https://reusables.reatom.dev/).
This branch has no common history with `main`. Do not merge it into `main`.

Each story film has the same argument. An app has a fault, code fixes it, and
the same action then works.

| Film selector | Length | Story |
| --- | --- | --- |
| [intro](src/intro.rs) | 35 s | A trip planner has three faults. Three copied files fix them. |
| [undo](src/undo.rs) | 18 s | A drawing is cleared by mistake. `withUndo` brings it back. |
| [debounce](src/debounce.rs) | 19.5 s | An old save lands after a newer one. `withDebounce` sends one save. |
| [scroll](src/scroll.rs) | 20 s | Pay seems dead, because the empty field is off the screen. `withFormScrollToError` goes to it. |
| [refetch](src/refetch.rs) | 20 s | Two people buy the same milk. `withRefetchOn` loads the list when its tab gets the focus. |
| [timer](src/timer.rs) | 20 s | A tea timer stops while the laptop sleeps. `reatomTimer` reads the clock. |
| [loading](src/loading.rs) | 18 s | A spinner flashes for each fast mail. `reatomLoadingIndicator` shows it only for a slow one. |
| [agent](src/agent.rs) | 18 s | The page moves, and a browser agent buys coffee. With `withMCP` it calls the action and buys tea. |
| [tweakpane](src/tweakpane.rs) | 20 s | Each try of a jump height needs an edit and a reload. `tweakpane` gives the atom a slider. |
| [copy](src/copy.rs) | 20 s | A button says "Copied", but the browser refused, and Ana gets an old note. `reatomClipboard` shows the real result. |
| [errors](src/errors.rs) | 20.5 s | A form shows one error two times and keeps both. `withFormErrorDisplay` keeps it at its field. |
| [autosave](src/autosave.rs) | 20 s | Nobody presses Save, and the flight meal has nuts. `withFormAutoSubmit` sends the note. |
| [queue](src/queue.rs) | 20.5 s | Three voice messages play at once. `reatomActionQueue` plays them one by one. |
| [send](src/send.rs) | 23 s | A mail goes to the wrong address, and Undo comes too late. With `withUndoableCommit` the request waits for an undo. |
| [confirm](src/confirm.rs) | 24 s | A cat steps on Cancel, and the pizza does not come. With `withDoubleCheck` the first tap only asks. |
| [follow](src/follow.rs) | 22.5 s | New messages pull the chat away from the door code. With `reatomStickToBottom` it stays where the reader is. |
| [pressed](src/pressed.rs) | 22 s | A drag paints a line while P is down. With `reatomPressed`, releasing Zoom restores Pan. |
| [clipboard](src/clipboard.rs) | 16 s | Earlier style: a paper copy and a button. |
| [history](src/lib.rs) | 20 s | Earlier style: a temperature dial. |

[ui.rs](src/ui.rs) has the windows, code, captions and keys of the story films.
[cues.rs](src/cues.rs) has the event times. The pictures and the score use them.
[tunnel.sksl](src/tunnel.sksl) draws the end of the story films. It is a port of
the screensaver of the Reatom site.

The end card shows the setup and `add` commands. They need the registry at
`https://reusables.reatom.dev/registry.json`. Before you publish a changed
film, run the commands that it shows in an empty project.

## Published files

The `clipboard` and `history` films are early versions and are not published. The
files of `queue`, `send`, `confirm` and `follow` go to `main` together with their
items, in pull request #50. For each other film, `main` has these files in `public/videos`:

| File | Format |
| --- | --- |
| `<film>.av1.mp4` | AV1, 10-bit, with Opus audio |
| `<film>.h264.mp4` | H.264 Main profile, 8-bit, CRF 26, with AAC audio |
| `<film>.jpg` | Poster, 1920 × 1080 |

Make them from an export below with the [web-video skill](.agents/skills/web-video/SKILL.md).
Select a poster frame that shows the fault:

```sh
bash .agents/skills/web-video/scripts/web-video.sh --output-dir web --poster-at 5 scroll.mp4
```

The posters are at 5 s (`scroll`), 5.9 s (`refetch`), 5.2 s (`timer`), 3.05 s
(`loading`), 4.5 s (`agent`), 6 s (`tweakpane`), 5.6 s (`copy`), 4.9 s (`errors`),
5 s (`autosave`), 2.7 s (`queue`), 5 s (`send`), 4.8 s (`confirm`), 6.2 s
(`follow`) and 5.6 s (`pressed`).

To publish a film, copy its three files to `public/videos` on `main`. Then add its
name, length and text to `src/lib/films.ts` and its check to
`.config/scripts/check-site.mjs`. The `title` is the name of the item, and the
item page finds its film by it.

[AGENTS.md](AGENTS.md) has the lessons from the films so far.

## Preview and export

Use Rust and a Mac with Metal. Run these commands in this directory.
Replace `intro` with any selector above. The default is `intro`.

```sh
cargo run --release -- preview 0s --film intro
cargo run --release -- strip --film intro
cargo run --release -- inspect --all-frames --film intro
cargo run --release -- inspect --pops --film intro
cargo run --release -- audio analyze --film intro
cargo run --release -- render --film intro -o intro.mp4
```

Local exports are 1920 × 1080 at 30 fps. The files in [src](src) define
the shots. The history mark follows the Reatom favicon.
The media folder contains Inter, Space Grotesk Bold and JetBrains Mono Medium.
See the OFL files for font licenses.

[score.rs](score.rs) synthesizes all the cues. The WAV files are included.
After changing the music, run the following after the first build.

```sh
rustc --edition 2024 -O score.rs -o target/score
target/score
```

## Motion references

The official [examples](https://github.com/dmtrKovalenko/fframes/tree/main/examples)
show how to combine different techniques. See [Made of Motion](https://fframes.studio/made-of-motion.mp4)
for transitions, [Shader Mode](https://fframes.studio/shader-mode.mp4) for GPU
effects, [Ripple](https://fframes.studio/ripple.mp4) for short interaction loops
and [Arm](https://fframes.studio/arm.mp4) for mechanical motion.
