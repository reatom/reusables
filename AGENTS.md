# Lessons from the films

[README.md](README.md) has the commands and the files. Read this file before you
plan, change or publish a film.

## The story

- Show an app with a fault, the few lines that fix it, and the same action that
  now works. The first five films were visual metaphors. They were rejected,
  because they did not show why a developer needs the item.
- Select an item only if the viewer can see its fault on the screen. Items for
  tests, logs or types help in the code, so they make weak films.
- Use a fault from daily life: a dead Pay button, two cartons of milk, a tea
  timer. It needs no explanation.
- Show the item in an app that has this behavior in real life. The first `send` film
  had an undo in a chat. It was rejected, because undo send is a habit of mail apps.
- Do not write slogans. A caption says what happens. Do not use the name of a
  private app.

## The facts

- Run the code on the screen before you draw it. Install the item from the live
  registry, check the types and run the exact lines in a browser. Also run the
  fault without the item, to prove that it is real.
- Keep the order of the lines valid. A `const` must come before its use.
- `npx jsrepo add <item>` fails in a project without a setup. The end card needs
  all three lines: install `jsrepo`, `init`, `add`. Run them in an empty project.
- The code card must have each line that the picture needs. The first version of
  the errors film did not show `visibleFieldError`, and without it the message at
  the field stays.
- The files go to `src/reatom/`.
- To make the browser refuse a copy, put the page in a frame from a different
  port, without `allow="clipboard-write"`. Use the headless shell of Chromium: it
  has its own clipboard, so the test does not change the clipboard of the Mac.

## The picture

- The code card has three lines of at most 62 characters.
- With the code card open, the app has the area from y = 516 to the bottom. An
  app that is 520 px high fits.
- A caption has the full width of 1620 px, about 36 characters.
- In captions, the gap after "You", "Your", "Two" and "Tune" is too wide. The measured
  width of these words is larger than the drawn width. Use other words.
- A comma in a caption also makes the gap after it too wide.
- Do not show a result before its cause, for example the label of an item that
  nobody bought yet.
- A fault that lasts only some frames needs a lasting mark. The loading film
  keeps each flash of the spinner on a time line.
- A phone gets a touch ring, not a mouse pointer.
- Cross-fade when a film starts its action again. A hard reset looks like an error.
- A wait has the same length in the film and in the code. The `send` film counts the
  three seconds of its `delayMs`.
- Keep the white disc of the logo. Without it, the logo disappears on a dark
  background.

## The checks

- Look at a contact sheet of each film, then at full frames. Small specks in a
  contact sheet can come from its size. Check them with `frame --crop`.
- `inspect --all-frames` must have no problems for a short film. The intro has
  warnings about the canvas edge in its slide transitions.
- `inspect --pops` always reports typing, clock hands, counters and the end
  tunnel. Look at the other findings.
- Set the gain in `src/lib.rs` for about -14.5 LUFS and a true peak below -1 dBTP.
- After a change to `ui.rs`, `cues.rs`, `lib.rs` or `score.rs`, export the
  published films again. The decoded picture and sound must be the same:
  `ffmpeg -v error -i film.mp4 -f md5 -`.

## The export

- Use the web-video skill for the web files, not your own ffmpeg settings. Run one
  film at a time. A film of 20 seconds needs less than two minutes on an Apple
  silicon Mac.
- Publish a film only after a person watched it with sound. Old video files stay
  in the Git history of `main`.
- An item that needs a draft browser API must say so in the picture, as the agent
  film does.

## Ideas for the next films

Nobody ran these faults in a browser yet. Do that first.

- `reatomThemePreference`: the app stays dark or light when the system changes.
- `withDocumentTitle`: many tabs of one app have the same title.
- `setupHashUrl`: a reload on a static host gives a "not found" page.
- `withFormSavedState`: the form asks about unsaved changes after a good save.
