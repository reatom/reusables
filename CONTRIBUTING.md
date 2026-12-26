# Contributing

## Set up

Use Node 26.13.0 and pnpm 12.18.0. [mise](https://mise.jdx.dev) reads the pinned
versions in `.config/mise.toml`:

```sh
mise install
mise run setup
mise run dev
```

Without mise, install those versions and run:

```sh
pnpm install --frozen-lockfile
pnpm exec playwright install chromium
pnpm dev
```

The site runs at http://localhost:4321/. The root workspace includes
the Remotion project, so one install and one lockfile cover both projects.

### Agent setup

For the five Karkas skills, use mise 2026.12.9 or newer. After `mise install`,
run `mise skills sync` in each worktree. The links in `.agents/skills/` and
`.claude/skills/` are local.
Commit [the mise lockfile](.config/mise.lock) with skill version changes.

See [agent instructions](AGENTS.md) and the [document map](specs/README.md).
Run `mise run backlog` to list deferred work and check its dependencies.

## Adding or changing a reusable

```sh
pnpm new withExample forms
```

makes a folder in `src/reusables/` with all files of an item:

| File                      | What it is for                                                   |
| ------------------------- | ---------------------------------------------------------------- |
| `with-example.ts`         | The source that users copy                                       |
| `with-example.md`         | The docs on the site and for agents                              |
| `with-example.test.ts`    | The tests. `.browser.test.ts` and `.node.test.ts` run only there |
| `with-example.example.ts` | One real use                                                     |
| `with-example.demo.tsx`   | The live demo on the site, see `src/site/demo.ts`                |
| `with-example.meta.ts`    | Description, group, level and search words                       |

Groups: `state`, `async`, `forms`, `routing`, `browser`, `react`, `tools`,
`testing`. The site, the registry, `llms.txt` and the page for agents are made
from these files.

### Levels

- `experimental`: a new item. Its API can change.
- `stable`: it has tests in Node and Chromium and a live demo, and two separate
  projects use it. A maintainer who is not the author agrees.
- `replaced`: a release of `@reatom/core` has the feature. The page names it.
  When the feature is in core but not yet released, set `meta.nextCore`.

### Core versions

`pnpm test:versions` runs all tests on each version in
`.config/core-versions.json` and writes `.var/versions.json`, which the site
shows. An item may fail on an old version. It must pass on the newest one.

### Browser and language features

The source of an item can use each JavaScript and browser feature that is
[Baseline Widely available](https://web.dev/baseline). Do not write longer code
for older browsers or an older TypeScript `lib`. Any other feature needs
feature detection, and the docs of the item must name it.

### Before a PR

```sh
pnpm format
mise run check
```

`check` runs jactionlint, then verifies formatting, site and reusable types, video types, Node and
Chromium tests, the registry and website build, and the built site's routes
and interactions. CI runs these checks on pull requests too. The pre-commit
hook formats staged files only.

For focused work:

```sh
pnpm test:node
pnpm test:browser
pnpm test:browser:ui
pnpm typecheck
pnpm build
pnpm test:site # requires a completed build
```

`mise run check`, `mise run test`, and `mise run build` call the same scripts.
Use `pnpm video:dev` for Remotion Studio and `pnpm video:build` to render the
promo. See [the video README](remotion/README.md).

## Generated registry

The registry is built from the `.meta.ts` files and is not in git. `pnpm dev`,
`pnpm typecheck` and `pnpm build` run `pnpm jsrepo:build` first, which writes:

- `registry.json`, which the site build reads
- `public/*.json`, which is published with the site and which users install from

To try an unpublished item in another project, run `pnpm dev` and use
`http://localhost:4321` as the registry address.

## Dependency updates

Dependabot checks npm dependencies and GitHub Actions weekly. Keep Reatom,
React, Vitest, and Remotion package families aligned. Run `pnpm update -r
--latest`, inspect peer dependencies with `pnpm peers check`, and run
`mise run check`. Commit the root `pnpm-lock.yaml` with dependency changes.

The site uses TypeScript 6 because `astro check` does not support TypeScript 7.
The video project uses TypeScript 7 independently.

## Repository layout

Tool settings and helper scripts live in `.config/`. Root TypeScript, jsrepo,
and Prettier files only forward to those settings for editor and CLI discovery.
The video project uses its own `.config/`. GitHub configuration stays in
`.github/`, where GitHub requires it.

Builds, caches, screenshots, and rendered video live in `.var/`. The install
script links Astro's required `.astro` directory to `.var/astro`. The generated
registry is the exception: see above.

Run `mise run lint` to lint workflows and Dependabot with pinned jactionlint.
