---
type: Reference
description: For contributors reading or writing a deferred task.
---

# Backlog

The backlog holds deferred work, including future plans. It is never a step before work.
A request starts at once, and nobody adds an entry for it.

An entry usually comes from other work:

- An agent or a reviewer finds a real defect outside the current change.
- The user says "later".
- An idea first needs a choice, a measurement or an event.
- A new product or a large change has parts that nobody builds yet.
- The user declines an idea, and the reason stops the same question from returning.

Each entry is one file, `specs/backlog/<slug>.md`. The change that does the work deletes it.

To choose deferred work, run `mise run backlog` on current main. It groups the entries by next
step. A ready entry waits until the entries in its `after` land on main. When the user asks what
to do next, recommend a ready entry, say why and stop. Start it when they ask for it.

## Adding an entry

On your own task branch, add deferred work in the same change and link the
entry in your report and pull request. In a read-only task, on another author's
branch or without a task branch, propose the entry and wait for approval.
Ask about decisions that block the current task directly.

First look for an entry about the same place and symptom, and update that one. The user decides
`worth`. Until then use `later`.

An agent fixes a failure that it finds only in two cases. The failure is a real risk: loss of saved
data, security, accessibility, or something rare for one person but expected across many, such as a
lost network. Or the agent can name what a real person plausibly does that causes it. It records any
other failure, for example one that only a script caused, as unproven, with `worth: later`. Use
`next: signal` to wait for a report from a person and `next: probe` for a check that someone can make.
Say what would prove that it happens to people. An entry with `worth: no` for the same failure already
settles it.

## Format

```markdown
---
worth: later
next: signal
added: 2026-01-31
---

# A demo cuts off long labels

Open the demo at 320 px with a 100-character label. The last word is hidden.
Wait for a report that a real label does not fit.
```

The file name and the heading say the outcome or the defect, not the fix. The heading also shows
which kind of entry it is:

- A defect or a gap states what happens now, in the present tense: "A demo cuts off long labels".
- A plan or a wish says "should": "A demo should support keyboard shortcuts".
- A declined idea says "We will not": "We will not track demo usage".

For a defect, write what a person sees, how to reproduce it, why it was put off and what would
settle it. For a planned part, write what a person will be able to do and link its plan or
scenarios if it has them.

| Field   | Values                                        | Meaning                                                                            |
| ------- | --------------------------------------------- | ---------------------------------------------------------------------------------- |
| `worth` | `yes`                                         | it will be done, only the time is open                                             |
|         | `later`                                       | nobody decided yet; the text says what would decide it                             |
|         | `no`                                          | decided against; the file stays while its reason stops the question from returning |
| `next`  | `ready`                                       | an agent can finish it without a question; only with `worth: yes`                  |
|         | `decision`                                    | a person must choose; the text names the options                                   |
|         | `probe`                                       | a measurement or an experiment, described in the text, comes first                 |
|         | `signal`                                      | nothing to do until the event in the text happens                                  |
| `after` | file names without `.md`, separated by commas | these entries must be merged first; optional                                       |
| `added` | a date                                        | never changes                                                                      |

An entry with `worth: no` has no `next`.

Use one line per field. Write `added` as `YYYY-MM-DD`. Give each prerequisite once.
Dependencies must be acyclic. A declined entry cannot be a prerequisite for open work.
A name in `after` that is missing from both the checkout and main counts as complete. Use a
relative Markdown link when you need to verify a document exists.
