import assert from 'node:assert/strict'
import { spawn } from 'node:child_process'
import { once } from 'node:events'
import { setTimeout } from 'node:timers/promises'
import { fileURLToPath } from 'node:url'
import { chromium } from 'playwright'

const port = Number(process.env.SITE_PORT ?? 4322)
const origin = `http://127.0.0.1:${port}`
const registryUrl = (
  process.env.PUBLIC_REGISTRY_URL || 'https://reusables.reatom.dev'
).replace(/\/+$/, '')
const base = `${origin}/`
const server = spawn(
  process.execPath,
  [
    fileURLToPath(
      new URL('../../node_modules/astro/bin/astro.mjs', import.meta.url),
    ),
    'preview',
    '--config',
    '.config/astro.config.mjs',
    '--ignore-lock',
    '--host',
    '127.0.0.1',
    '--port',
    String(port),
  ],
  { stdio: ['ignore', 'pipe', 'pipe'] },
)
let output = ''
server.stdout.on('data', (data) => {
  output += data
})
server.stderr.on('data', (data) => {
  output += data
})
let browser

try {
  let ready = false
  for (let attempt = 0; attempt < 100; attempt++) {
    if (server.exitCode !== null) throw new Error(`Preview exited: ${output}`)
    try {
      const response = await fetch(base)
      if (response.ok) {
        ready = true
        break
      }
    } catch {
      /* Wait for the preview process to listen. */
    }
    await setTimeout(100)
  }
  assert.ok(ready, `Preview did not start: ${output}`)
  browser = await chromium.launch()
  const context = await browser.newContext({
    permissions: ['clipboard-read', 'clipboard-write'],
  })
  const page = await context.newPage()
  page.setDefaultTimeout(5000)
  const errors = []
  const mediaRequests = []
  page.on('console', (message) => {
    if (message.type() === 'error') errors.push(message.text())
  })
  page.on('request', (request) => {
    if (request.url().startsWith(base + 'videos/'))
      mediaRequests.push(request.url())
    if (
      !request
        .url()
        .replace(/^blob:/, '')
        .startsWith(origin + '/')
    )
      errors.push(request.url())
  })
  page.on('pageerror', (error) => errors.push(error.message))
  async function checkSkipLink() {
    await page
      .getByRole('link', { name: 'Skip to content', exact: true })
      .focus()
    await page.keyboard.press('Enter')
    assert.equal(
      await page.evaluate(
        () => document.activeElement === document.querySelector('main'),
      ),
      true,
      'Skip link must focus the main content',
    )
    await page.keyboard.press('Tab')
    assert.equal(
      await page.evaluate(() =>
        document.querySelector('main').contains(document.activeElement),
      ),
      true,
      'Tab after the skip link must bypass header navigation',
    )
  }
  // Hold back the modules to compare the first layout with the interactive one.
  async function checkLoad(url = base) {
    const catalog = url === base
    const elements = page.locator(
      catalog
        ? '.intro, .tools, .toolbar, [data-reusable]'
        : '#live, .usage, .install, .reading, .tabs, .panel',
    )
    const scripts = Promise.withResolvers()
    const hold = async (route) => {
      await scripts.promise
      await route.continue()
    }
    const bounds = () =>
      elements.evaluateAll((elements) =>
        elements.map((el) => el.getBoundingClientRect().toJSON()),
      )
    await page.route('**/*.js', hold)
    let before
    try {
      await page.goto(url, { waitUntil: 'commit' })
      // On a slow connection the toolbar can arrive before the first card.
      // Wait for the full document and its styles while modules stay blocked.
      await page.waitForFunction(
        () =>
          document.readyState !== 'loading' &&
          [...document.querySelectorAll('link[rel="stylesheet"]')].every(
            (link) => link.sheet,
          ),
      )
      if (!catalog) {
        assert.ok(await page.locator('.interactive').isVisible())
        assert.ok(await page.locator('#live .usage pre').isVisible())
        assert.equal(
          await page.locator('.panel:visible').getAttribute('id'),
          'Source',
        )
      }
      before = await bounds()
    } finally {
      scripts.resolve()
    }
    await page.waitForLoadState('load')
    await page.unroute('**/*.js', hold)
    if (!catalog) await page.locator('#live .view').waitFor()
    assert.deepEqual(
      await bounds(),
      before,
      `${url} shifted while scripts loaded`,
    )
  }
  async function checkFilm(name, seconds) {
    const url = base + 'videos/' + name
    const publicPage = new URL(new URL(page.url()).pathname, registryUrl).href
    const media = registryUrl + '/videos/' + name
    const player = registryUrl + '/embed/' + name
    const meta = (key) =>
      page
        .locator(`head meta[property="${key}"], head meta[name="${key}"]`)
        .getAttribute('content')
    assert.equal(await meta('og:url'), publicPage)
    assert.equal(await meta('og:video'), media + '.h264.mp4')
    assert.equal(await meta('og:image'), media + '.jpg')
    assert.equal(await meta('twitter:card'), 'player')
    assert.equal(await meta('twitter:player'), player + '/')
    assert.equal(await meta('twitter:player:stream'), media + '.h264.mp4')
    assert.equal(
      await page
        .locator('link[type="application/json+oembed"]')
        .getAttribute('href'),
      player + '.json',
    )
    const embed = await (await fetch(base + 'embed/' + name + '.json')).json()
    assert.equal(embed.thumbnail_url, media + '.jpg')
    assert.ok(embed.html.includes(`src="${player}/"`))
    const link = page.getByRole('link', {
      name: name === 'intro' ? /Watch overview/ : /Watch walkthrough/,
    })
    assert.equal(await link.evaluate((el) => el.href), url + '.h264.mp4')
    assert.ok(!mediaRequests.some((request) => request.startsWith(url + '.')))
    await link.focus()
    await page.keyboard.press('Enter')
    const dialog = page.getByRole('dialog')
    const video = dialog.locator('video')
    assert.equal(await video.evaluate((el) => el.poster), url + '.jpg')
    assert.deepEqual(
      await video
        .locator('source')
        .evaluateAll((sources) => sources.map((s) => s.src)),
      [url + '.av1.mp4', url + '.h264.mp4'],
    )
    await page.waitForFunction(
      () => document.querySelector('video')?.currentTime > 0,
    )
    assert.equal(await video.evaluate((el) => el.duration), seconds)
    for (const platform of ['X', 'LinkedIn', 'Telegram']) {
      const share = dialog.getByRole('link', { name: 'Share on ' + platform })
      const intent = new URL(await share.getAttribute('href'))
      assert.equal(intent.searchParams.get('url'), publicPage + '#watch')
    }
    await dialog.getByRole('button', { name: 'Copy link' }).click()
    await page.waitForFunction(
      async (link) => (await navigator.clipboard.readText()) === link,
      publicPage + '#watch',
    )
    assert.equal(
      await dialog.locator('a[download]').evaluate((el) => el.href),
      url + '.h264.mp4',
    )
    if (name === 'intro') await page.keyboard.press('Escape')
    else await dialog.getByRole('button', { name: 'Close video' }).click()
    await video.waitFor({ state: 'detached' })
    assert.ok(await link.evaluate((el) => document.activeElement === el))
  }
  await checkLoad()
  assert.equal(await page.locator('nav h1').innerText(), 'Reatom Reusables')
  await checkFilm('intro', 35)
  assert.equal(
    await page
      .getByRole('link', { name: 'Setup guide' })
      .evaluate((el) => el.href),
    base + 'setup/',
  )
  assert.equal(
    await page.getByRole('link', { name: 'Reatom Docs' }).getAttribute('href'),
    'https://reatom.dev/',
  )
  await checkSkipLink()
  await page.locator('.tools').waitFor({ state: 'visible' })
  const cards = page.locator('[data-reusable]')
  const count = await cards.count()
  assert.ok(count > 0, 'The catalog must contain reusables')
  const links = await cards.evaluateAll((cards) =>
    cards.map((card) => card.querySelector('a').href),
  )
  // Users install from these files, so each item on the site must have one.
  const fetchJson = async (url) => {
    const response = await fetch(url)
    assert.equal(response.status, 200, `Not published: ${url}`)
    return response.json()
  }
  const registry = await fetchJson(`${base}registry.json`)
  assert.deepEqual(
    registry.items.map((item) => `${base}${item.name}/`).sort(),
    links.map((link) => link.replace(/\/?$/, '/')).sort(),
    'The published registry must list the items on the site',
  )
  for (const { name } of registry.items) {
    const { files } = await fetchJson(`${base}${name}.json`)
    assert.ok(
      files.some((file) => file.role === 'file'),
      `${name}.json has no source file`,
    )
    for (const file of files) {
      assert.equal(
        typeof file.content,
        'string',
        `${name}.json has no content for ${file.path}`,
      )
    }
  }
  async function checkLayout(currentPage) {
    for (const width of [1440, 768, 390, 320]) {
      await page.setViewportSize({ width, height: 844 })
      assert.equal(
        await page.evaluate(
          () => document.documentElement.scrollWidth <= innerWidth,
        ),
        true,
        `Overflow on ${page.url()} at ${width}px`,
      )
      if (currentPage) {
        const nav = page.getByRole('navigation', { name: 'Main' })
        assert.equal(
          await nav.locator('[aria-current=page]').innerText(),
          currentPage,
        )
        const positions = await nav.locator('.nav-link').evaluateAll((links) =>
          links.map((link) => {
            const box = link.getBoundingClientRect()
            const label = link.querySelector('span').getBoundingClientRect()
            return [box.top, box.height, label.height ? label.top : null]
          }),
        )
        assert.equal(positions.length, 4)
        const [top, height, labelTop] = positions[0]
        assert.ok(height >= 40)
        for (const [y, h, label] of positions) {
          assert.equal(y, top)
          assert.equal(h, height)
          if (label !== null)
            assert.equal(label, labelTop, `Header labels at ${width}px`)
        }
      }
    }
    await page.setViewportSize({ width: 1440, height: 1000 })
  }
  async function pictures(name) {
    if (!process.env.SITE_SHOTS) return
    await page.evaluate(() => document.fonts.ready)
    await page.mouse.move(0, 0)
    await page.evaluate(() => {
      document.activeElement?.blur()
      window.scrollTo(0, 0)
    })
    for (const width of [1440, 390]) {
      await page.setViewportSize({ width, height: width === 390 ? 844 : 1000 })
      for (const scheme of ['light', 'dark']) {
        if ((await page.locator('html').getAttribute('data-scheme')) !== scheme)
          await page.locator('#theme').click()
        await page.mouse.move(0, 0)
        await page.evaluate(
          () =>
            new Promise((resolve) =>
              requestAnimationFrame(() => requestAnimationFrame(resolve)),
            ),
        )
        await page.screenshot({
          path: `${process.env.SITE_SHOTS}/${name}-${width}-${scheme}.png`,
          fullPage: true,
        })
      }
    }
    await page.locator('#theme').click()
  }
  await pictures('index')
  await checkLayout()
  const clipboard = () => page.evaluate(() => navigator.clipboard.readText())
  const columns = () =>
    cards.evaluateAll(
      (items) => new Set(items.map((item) => item.offsetLeft)).size,
    )
  const list = page.getByRole('button', { name: 'List view' })
  await list.click()
  assert.equal(await columns(), 1)
  await checkLoad()
  await page.setViewportSize({ width: 390, height: 844 })
  await checkLoad()
  await page.setViewportSize({ width: 1440, height: 1000 })
  await pictures('list')
  await checkLayout()
  await page.locator('[data-sort=lines]').click()
  const lines = () =>
    cards.evaluateAll((items) =>
      items.map((item) => Number(item.dataset.lines)),
    )
  const ascending = (await lines()).toSorted((a, b) => a - b)
  assert.deepEqual(await lines(), ascending)
  await page.locator('[data-sort=lines]').click()
  assert.deepEqual(await lines(), ascending.toReversed())
  const search = page.getByRole('searchbox', { name: 'Search reusables' })
  await page.keyboard.press('/')
  assert.ok(await search.evaluate((el) => el.matches(':focus-visible')))
  await search.press('Enter')
  assert.equal(new URL(page.url()).pathname, '/')
  await search.fill('with')
  await search.press('Enter')
  assert.equal(new URL(page.url()).pathname, '/')
  await search.fill('previous value')
  assert.equal(await page.locator('[data-reusable]:visible').count(), 1)
  assert.equal(
    await page.locator('[data-reusable]:visible').getAttribute('data-reusable'),
    'withHistory',
  )
  await search.dispatchEvent('keydown', { key: 'Enter', isComposing: true })
  assert.equal(new URL(page.url()).pathname, '/')
  await search.press('Enter')
  await page.waitForURL(base + 'withHistory/')
  await page.goBack()
  await search.waitFor()
  await page.locator('[data-filter=state]').click()
  const url = new URL(page.url())
  assert.equal(url.searchParams.get('q'), 'previous value')
  assert.equal(url.searchParams.get('group'), 'state')
  await page.reload()
  assert.equal(await list.getAttribute('aria-pressed'), 'true')
  assert.equal(await search.inputValue(), 'previous value')
  await page
    .getByRole('button', { name: 'Copy install command for withHistory' })
    .click()
  await page.locator('#toast').waitFor()
  assert.equal(await clipboard(), `npx jsrepo add ${registryUrl}/withHistory`)
  await page.locator('[data-filter=forms]').click()
  await page.getByRole('button', { name: 'Clear filters' }).click()
  assert.equal(await page.locator('[data-reusable]:visible').count(), count)
  assert.equal(await search.inputValue(), '')
  assert.ok(await search.evaluate((el) => el.matches(':focus')))
  await page.locator('[data-filter=state]').click()
  assert.deepEqual(
    await page
      .locator('[data-reusable]:visible')
      .evaluateAll((cards) => [
        ...new Set(cards.map((el) => el.dataset.group)),
      ]),
    ['state'],
  )
  await page.locator('[data-filter=all]').click()
  await page.getByRole('button', { name: 'Grid view' }).click()
  assert.ok((await columns()) > 1)
  await page.getByRole('link', { name: 'FAQ', exact: true }).click()
  assert.equal(page.url(), base + 'about/#faq')
  const faq = page.locator('#faq')
  assert.equal(await faq.locator('details').count(), 5)
  await faq
    .getByText('Do I have to use jsrepo?', { exact: true })
    .press('Enter')
  assert.ok(
    await faq
      .getByRole('link', { name: 'manual setup instructions' })
      .isVisible(),
  )
  await page.getByRole('link', { name: 'Setup', exact: true }).click()
  assert.equal(page.url(), base + 'setup/')
  await checkLayout('Setup')
  await pictures('setup')
  await page.getByRole('button', { name: 'Copy setup command' }).click()
  await page.locator('#toast').waitFor()
  assert.equal(
    await clipboard(),
    `npm install -D jsrepo && npx jsrepo init ${registryUrl}`,
  )

  await page.getByRole('link', { name: 'About', exact: true }).click()
  assert.equal(page.url(), base + 'about/')
  await checkLayout('About')
  await pictures('about')
  assert.match(
    await page
      .getByRole('link', { name: 'Submit your reusable' })
      .getAttribute('href'),
    /CONTRIBUTING\.md/,
  )
  await page.goto(base + '#setup')
  await page.waitForURL(base + 'setup/')

  for (const url of links) {
    const response = await page.goto(url)
    assert.equal(response.status(), 200, `Broken reusable route: ${url}`)
    const name = await page.locator('h1').textContent()
    const doc = await fetch(base + name + '.md')
    assert.ok(
      doc.ok && (await doc.text()).startsWith('#'),
      `Missing documentation: ${name}`,
    )
    await checkSkipLink()
    const source = page.getByRole('tab', { name: 'Source' })
    await source.focus()
    await page.keyboard.press('ArrowRight')
    assert.equal(
      await page
        .getByRole('tab', { name: 'Example' })
        .getAttribute('aria-selected'),
      'true',
    )
    assert.equal(await page.getByRole('tabpanel').count(), 1)
    assert.ok(await page.locator('#api').isHidden())
    await page.keyboard.press('End')
    assert.equal(await page.getByRole('tabpanel').getAttribute('id'), 'api')
    assert.ok((await page.locator('#api').innerText()).trim())
    await page.keyboard.press('Home')
    assert.equal(await source.getAttribute('aria-selected'), 'true')
    const demo = page.locator('#live [data-demo]')
    if (await demo.count()) {
      await page.locator('#live').scrollIntoViewIfNeeded()
      await demo.locator('.view').waitFor()
    }
    assert.ok((await page.locator('#live .usage code').textContent()).trim())
    await checkLayout()
    assert.equal(
      await page.locator('.install code').textContent(),
      `npx jsrepo add ${registryUrl}/${name}`,
    )
    if (name === 'reatomClipboard') {
      await pictures('clipboard')
      await page.getByRole('tab', { name: 'API' }).click()
      for (const width of [1440, 1100, 768, 390, 320]) {
        await page.setViewportSize({ width, height: 844 })
        const split = await page
          .locator('.api td code')
          .evaluateAll((nodes) =>
            nodes
              .filter(
                (node) =>
                  !/\s/.test(node.textContent) &&
                  node.getClientRects().length > 1,
              )
              .map((node) => node.textContent),
          )
        assert.deepEqual(split, [], 'Split API identifiers at ' + width + 'px')
      }
      await page.setViewportSize({ width: 1440, height: 1000 })
    }
    if (name === 'reatomPressed') {
      const tools = demo.getByRole('group', { name: 'Temporary tools' })
      const active = demo.locator('output').first()
      const held = demo.locator('output').last()
      await tools.getByRole('button', { name: 'Pan P' }).focus()
      await page.keyboard.down('p')
      await tools.getByRole('button', { name: 'Zoom Z' }).hover()
      await page.mouse.down()
      await page.keyboard.down('p')
      await held.filter({ hasText: /^Zoom, Pan$/ }).waitFor()
      assert.equal(await active.textContent(), 'Zoom')
      await page.mouse.move(0, 0)
      await page.mouse.up()
      await held.filter({ hasText: /^Pan$/ }).waitFor()
      assert.equal(await active.textContent(), 'Pan')
      await page.evaluate(() => window.dispatchEvent(new Event('blur')))
      await held.filter({ hasText: /^None$/ }).waitFor()
      assert.equal(await active.textContent(), 'Draw')
      await page.keyboard.up('p')
    }
    if (name === 'withCommand') {
      const grid = demo.getByRole('checkbox', { name: 'Grid' })
      await demo.getByRole('button', { name: 'Show grid G' }).click()
      await demo.getByRole('button', { name: 'Hide grid G' }).waitFor()
      assert.ok(await grid.isChecked())
      await grid.press('g')
      await demo.getByRole('button', { name: 'Show grid G' }).waitFor()
      assert.ok(!(await grid.isChecked()))
      const lock = demo.getByRole('button', {
        name: 'Lock editing',
        exact: true,
      })
      await lock.click()
      const unlock = demo.getByRole('button', { name: 'Unlock editing' })
      await unlock.press('g')
      assert.ok(await grid.isDisabled())
      assert.ok(!(await grid.isChecked()))
    }
    if (name === 'withEveryFrame') {
      await demo.getByRole('button', { name: 'Mount counter' }).click()
      await demo
        .locator('output')
        .filter({ hasText: /^[1-9]/ })
        .waitFor()
      await demo.getByRole('button', { name: 'Remove counter' }).click()
      await demo.getByText('Stopped', { exact: true }).waitFor()
      assert.equal(await demo.locator('output').count(), 0)
    }
    if (name === 'withHistory') {
      const usage = await page.locator('#live .usage code').textContent()
      assert.match(usage, /counter\.history\.subscribe/)
      await page.getByRole('button', { name: 'Copy usage' }).click()
      await page.waitForFunction(
        async (text) => (await navigator.clipboard.readText()) === text,
        usage,
      )
      assert.equal(await page.locator('#Usage .filename').count(), 1)
      assert.equal(
        await page.locator('#Usage .filename').textContent(),
        'with-history.example.ts',
      )
      const value = demo.locator('.demo-value')
      assert.equal(await value.textContent(), '0')
      const first = demo.getByRole('button').first()
      await first.focus()
      await page.keyboard.press('Enter')
      assert.equal(await value.textContent(), '-1')
      await demo.locator('.entry[data-value="counter.history"]').waitFor()
      assert.match(
        await demo.getByRole('log').textContent(),
        /counter\.set.*counter\.history/,
      )
      assert.ok(await page.locator('#connector path').getAttribute('d'))
      await page.reload()
      const plus = demo.getByRole('button', { name: 'Add one' })
      await plus.click()
      await plus.click()
      await pictures('withHistory')
      await page.setViewportSize({ width: 390, height: 844 })
      await page.evaluate(() => window.scrollTo(0, 0))
      const box = await first.boundingBox()
      assert.ok(box.y >= 0 && box.y + box.height < 844)
      await demo.getByRole('switch').click()
      await plus.click()
      assert.equal(await demo.locator('[data-current] b').textContent(), '2')
      assert.equal(await value.textContent(), '3')
      await demo.getByRole('switch').click()
      assert.equal(await demo.locator('[data-current] b').textContent(), '3')
      await page.locator('.jump').click()
      assert.ok(
        await page.locator('.hit').evaluate((el) => el.matches(':focus')),
      )
      await page
        .getByRole('button', { name: 'Copy for agent with jsrepo' })
        .click()
      await page.locator('#toast').waitFor()
      const withJsrepo = await clipboard()
      assert.ok(
        withJsrepo.includes(`npx jsrepo add ${registryUrl}/withHistory`),
      )
      assert.ok(withJsrepo.includes(`${registryUrl}/withHistory.md`))
      await page
        .getByRole('button', { name: 'Copy for agent without jsrepo' })
        .click()
      await page.waitForFunction(async () =>
        (await navigator.clipboard.readText()).includes('withHistory.json'),
      )
      const direct = await clipboard()
      assert.ok(direct.includes(`${registryUrl}/withHistory.json`))
      assert.match(direct, /role "file".*registryDependencies/s)
      assert.doesNotMatch(direct, /npx jsrepo/)
    }
    if (name === 'withUndo') {
      const note = demo.getByRole('textbox')
      await note.fill('Keep this edit')
      await checkFilm('undo', 18)
      assert.equal(await note.inputValue(), 'Keep this edit')
    }
    if (name === 'withDebounce') await checkFilm('debounce', 19.5)
    if (name === 'withFormScrollToError') await checkFilm('scroll', 20)
    if (name === 'withRefetchOn') await checkFilm('refetch', 20)
    if (name === 'reatomTimer') await checkFilm('timer', 20)
    if (name === 'reatomLoadingIndicator') await checkFilm('loading', 18)
    if (name === 'withMCP') await checkFilm('agent', 18)
    if (name === 'tweakpane') await checkFilm('tweakpane', 20)
    if (name === 'reatomClipboard') await checkFilm('copy', 20)
    if (name === 'withFormErrorDisplay') await checkFilm('errors', 20.5)
    if (name === 'withFormAutoSubmit') await checkFilm('autosave', 20)
    if (name === 'reatomActionQueue') await checkFilm('queue', 20.5)
    if (name === 'withUndoableCommit') await checkFilm('send', 23)
    if (name === 'withDoubleCheck') await checkFilm('confirm', 24)
    if (name === 'reatomStickToBottom') await checkFilm('follow', 22.5)
    await page.locator('#theme').focus()
    await page.keyboard.press('Space')
    assert.equal(await page.locator('html').getAttribute('data-scheme'), 'dark')
    await checkLayout()
    await page.keyboard.press('Space')
    assert.equal(
      await page.locator('html').getAttribute('data-scheme'),
      'light',
    )
  }
  for (const [width, height] of [
    [320, 844],
    [390, 844],
    [1000, 720],
    [1066, 844],
    [1440, 800],
    [1440, 1000],
  ]) {
    await page.setViewportSize({ width, height })
    await checkLoad(base + 'withHistory/')
    const summary = await page.locator('.summary').boundingBox()
    const live = await page.locator('#live').boundingBox()
    const install = await page.locator('.install').boundingBox()
    const reading = await page.locator('.reading').boundingBox()
    if (width >= 1000) {
      assert.ok(summary.x + summary.width <= install.x)
      assert.ok(summary.y + summary.height <= live.y)
      assert.ok(install.x > reading.x)
      assert.equal(install.x + install.width, reading.x + reading.width)
      assert.ok(install.y + install.height <= reading.y)
      assert.equal(live.y, reading.y)
    } else {
      assert.ok(live.y + live.height <= install.y)
      assert.ok(install.y + install.height <= reading.y)
    }
    assert.equal(
      await page
        .locator('.sandbox')
        .evaluate((el) => getComputedStyle(el).position),
      width >= 1000 ? 'sticky' : 'static',
    )
  }
  await page.goto(base + 'withHistory/#Tests')
  assert.equal(await page.getByRole('tabpanel').getAttribute('id'), 'Tests')
  await page.getByRole('tab', { name: 'API', exact: true }).click()
  assert.equal(new URL(page.url()).hash, '#api')
  await page.reload()
  assert.equal(await page.getByRole('tabpanel').getAttribute('id'), 'api')
  const api = await page.locator('#api').boundingBox()
  const bar = await page.locator('.tabs').boundingBox()
  assert.ok(bar.y >= 0 && api.y >= bar.y + bar.height && api.y < 844)
  await page.locator('#live .view').waitFor()
  await page.evaluate(() => window.scrollBy(0, 600))
  assert.equal((await page.locator('.tabs').boundingBox()).y, 0)
  const sidebar = await page.locator('.sandbox').boundingBox()
  assert.ok(sidebar.y >= 0 && sidebar.y + sidebar.height <= 844)
  await page.locator('.jump').click()
  assert.equal(await page.getByRole('tabpanel').getAttribute('id'), 'Source')
  assert.ok(await page.locator('.hit').evaluate((el) => el.matches(':focus')))
  const lineUrl = page.url()
  await page.getByRole('tab', { name: 'API' }).click()
  await page.goto(lineUrl)
  await page.locator('.hit').waitFor()
  const line = await page.locator('.hit').boundingBox()
  assert.ok(line.y >= bar.height && line.y + line.height <= 844)
  await page.getByRole('tab', { name: 'Example' }).click()
  assert.equal(new URL(page.url()).hash, '#Usage')
  await page.reload()
  assert.equal(await page.getByRole('tabpanel').getAttribute('id'), 'Usage')
  await page.getByRole('link', { name: /^state$/i }).click()
  assert.equal(new URL(page.url()).searchParams.get('group'), 'state')
  await page.locator('[data-filter=state][aria-pressed]').waitFor()
  assert.equal(
    await page.locator('[data-filter=state]').getAttribute('aria-pressed'),
    'true',
  )
  const staticPage = await browser.newPage({
    javaScriptEnabled: false,
    colorScheme: 'dark',
    viewport: { width: 320, height: 844 },
  })
  for (const film of [
    'intro',
    'debounce',
    'undo',
    'scroll',
    'refetch',
    'timer',
    'loading',
    'agent',
    'tweakpane',
    'copy',
    'errors',
    'autosave',
    'queue',
    'send',
    'confirm',
    'follow',
  ]) {
    await staticPage.goto(base + 'embed/' + film + '/')
    const player = staticPage.locator('video[controls]:not([autoplay])')
    assert.equal(
      await player.evaluate((el) => el.poster),
      base + 'videos/' + film + '.jpg',
    )
  }
  await page.goto(base + 'withUndo/#watch')
  const shared = page.getByRole('dialog', { name: 'withUndo' })
  assert.ok(await shared.locator('video').evaluate((el) => el.paused))
  await page.keyboard.press('Escape')
  await page.waitForURL(base + 'withUndo/')
  assert.equal(await page.locator('dialog.film').count(), 0)
  await staticPage.goto(base)
  assert.equal(
    await staticPage
      .getByRole('link', { name: /Watch overview/ })
      .evaluate((el) => el.href),
    base + 'videos/intro.h264.mp4',
  )
  assert.equal(await staticPage.locator('[data-reusable]').count(), count)
  assert.equal(await staticPage.locator('.groups').isVisible(), false)
  assert.ok(
    await staticPage
      .getByRole('link', { name: 'Submit your reusable' })
      .isVisible(),
  )
  const background = () =>
    staticPage.evaluate(() => getComputedStyle(document.body).backgroundColor)
  const dark = await background()
  await staticPage.emulateMedia({ colorScheme: 'light' })
  assert.notEqual(await background(), dark)
  await staticPage.goto(base + 'withUndo/')
  assert.equal(
    await staticPage
      .getByRole('link', { name: /Watch walkthrough/ })
      .evaluate((el) => el.href),
    base + 'videos/undo.h264.mp4',
  )
  await staticPage.goto(base + 'withHistory/')
  for (const selector of [
    '#live .usage pre',
    '#Source',
    '#Usage',
    '.api',
    '#Tests',
  ])
    assert.ok(await staticPage.locator(selector).isVisible())
  assert.deepEqual(errors, [], 'Browser runtime errors')
  console.log(
    `Site checks passed for ${count} routes, demos, published files, search, filters, keyboard, clipboard, layouts, themes and no-JS pages.`,
  )
} finally {
  await browser?.close()
  const closed = once(server, 'exit')
  server.kill('SIGTERM')
  if (server.exitCode === null) await closed
}
