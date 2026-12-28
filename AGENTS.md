# Working on Reatom Reusables

These project rules take precedence over skills. Write code comments and project
documents in English. Explain only what a reader cannot infer from the code.

## Process

Start each task in a separate worktree from current main. Follow
[setup](CONTRIBUTING.md#set-up) in a trusted checkout. Use the installed skills
in `.agents/skills/` for these tasks:

- `onboard-project` for project setup
- `design-change` for changes to a reusable, the registry or the site
- `experiment` to compare approaches
- `deliver-task` to implement a change
- `review-change` for an independent review

Use the [document map and glossary](specs/README.md). Check local reusables and
the released core API before adding a helper. The public registry is
https://reusables.reatom.dev. Follow the [item rules](CONTRIBUTING.md#adding-or-changing-a-reusable)
for maturity, supported core versions and browser features. If the request and
those rules leave compatibility open, ask before changing a copied API, stored
data, a registry path or a shared URL.

A direct request starts work. For deferred work, run `mise run backlog` and follow
the [entry rules](specs/backlog/README.md#adding-an-entry). In a read-only task
or on another author's branch, only propose entries.

## Verification

Use `mise run setup` for preparation and `mise run check` for validation.
Follow [Before a PR](CONTRIBUTING.md#before-a-pr). For CI coverage, run
`pnpm test:versions` before `pnpm build` and `pnpm test:site` so the site includes
the version results. Test copied code in Node and Chromium where applicable.
Check visible changes on the running site at phone and laptop widths.
Keep local evidence in `.var/`. Follow the [output rules](CONTRIBUTING.md#repository-layout).

## How a change lands

Commit the change and delegate an independent review. Automatic review is
authorized. Give the reviewer the base and head commits, scope and check results.
Use the severity rules in `review-change`. Include reactive state and cleanup in
reviews of Reatom changes, and keyboard and layout checks for UI changes.
Repeat review after a blocker, a `should` or a behavior change until approval.
Each round uses at least one additional model run. After three consecutive
rounds without approval, stop before pushing and report open findings.

Agents may push their own branches, open and update pull requests and publish
evidence there. Check evidence for secrets and personal data first. Respect
local-only requests. Merge only on an explicit user request.
