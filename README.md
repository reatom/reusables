# Reatom reusables

Source files for [Reatom](https://reatom.dev) that you copy into your project:
extensions, factories and tools, each with docs, tests and a live example.

**https://reatom.github.io/reusables**

## Install

Once in a project:

```sh
npm install -D jsrepo
npx jsrepo init https://reatom.github.io/reusables
```

Then for each item:

```sh
npx jsrepo add withHistory
```

The files go to `src/reatom`. Change the paths in `jsrepo.config.ts`. Add
`--with test`, `--with doc` or `--with example` for the other files of an item.

## Update

The first line of a copied file names the item and the commit it comes from.

- A copy without own changes: `npx jsrepo update withHistory`. It shows the
  difference first.
- A changed copy: the page `https://reatom.github.io/reusables/<item>.md` says
  how to merge the old original, the new original and your file.

## Agents

[llms.txt](https://reatom.github.io/reusables/llms.txt) lists all items. Each
item has a page with docs and source, for example
[withHistory.md](https://reatom.github.io/reusables/withHistory.md).

## Moving from the GitHub address

The registry is now published with the site. `github/reatom/reusables` and
`https://github.com/reatom/reusables` answer `404` for `registry.json`. Change
the address in your `jsrepo.config.ts` or `.mts`; your paths and the files you
already added stay as they are:

```diff
- registries: ['github/reatom/reusables'],
+ registries: ['https://reatom.github.io/reusables'],
```

## Development

```sh
mise install
mise run setup
pnpm dev
```

See [CONTRIBUTING.md](CONTRIBUTING.md). `pnpm new withExample` makes a new item.

## License

MIT
