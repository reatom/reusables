---
worth: later
next: probe
added: 2026-12-26
---

# Vitest writes failure screenshots outside .var/

Run `pnpm test:versions` in a clean checkout. Browser failures on core
`1000.15.2` leave untracked images in `.vitest/attachments/`. They appear
in `git status` and can enter a commit by mistake.

The images do not affect the test results. Check which Vitest setting puts
both attachments and failure screenshots under `.var/` and confirm that
the test report still opens them.
