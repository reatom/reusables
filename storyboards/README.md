# Storyboards

Key frames for films about `reatomActionQueue` (`queue`), `withUndoableCommit`
(`send`), `withDoubleCheck` (`confirm`) and `reatomStickToBottom` (`follow`).

The `send` film changed later: it shows a mail app, not a chat.

[frames.mjs](frames.mjs) draws them with the colors, fonts and sizes of
[ui.rs](../src/ui.rs). It needs a checkout of `main` with its packages installed:

```sh
mkdir -p frames
node storyboards/frames.mjs <main checkout> media frames
```

[facts.browser.test.tsx](facts.browser.test.tsx) runs each fault and the code
lines of the films in Chromium. Copy it to `src/reusables/film-probe/` in a
checkout that has the four items, then run:

```sh
pnpm test:browser src/reusables/film-probe
```
