import assert, { strictEqual } from 'node:assert/strict'
import { mkdir, readFile, writeFile } from 'node:fs/promises'
import { extname, resolve, sep } from 'node:path'
import { chromium } from 'playwright'
import { build } from 'vite'

const out = resolve('evidence')
await mkdir(out, { recursive: true })
const baseUrl = 'http://temporal-gate.test/'
const dist = resolve('dist')
const audits = await build({
  configFile: false, define: { 'process.env.NODE_ENV': '"production"' },
  build: {
    write: false, minify: false,
    lib: { entry: resolve('scripts/browser-audit.ts'), formats: ['iife'], name: 'TemporalAudit', fileName: 'audit' },
    rollupOptions: { output: { inlineDynamicImports: true } },
  },
  logLevel: 'error',
})
const errors = []
const browser = await chromium.launch({
  executablePath: process.env.CHROME_BIN || undefined,
  args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'],
})
const view = { width: 1360, height: 970 }
const mime = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css' }

async function installRoutes(page) {
  page.on('pageerror', error => errors.push(error.message))
  page.on('console', message => {
    if (message.type() === 'error' || /WebGL:|GL_INVALID/.test(message.text())) errors.push(message.text())
  })
  await page.route(baseUrl + '**', async route => {
    const rel = new URL(route.request().url()).pathname.slice(1) || 'index.html'
    const path = resolve(dist, rel)
    if (!path.startsWith(dist + sep)) return route.abort()
    try {
      await route.fulfill({ body: await readFile(path), contentType: mime[extname(path)] ?? 'application/octet-stream' })
    } catch (error) {
      errors.push(String(error))
      await route.abort()
    }
  })
}

async function clock(page) {
  await page.addInitScript(() => {
    let now = 0
    let callbacks = []
    Object.defineProperty(performance, 'now', { value: () => now })
    window.requestAnimationFrame = fn => callbacks.push(fn)
    window.renderAt = time => {
      now = time
      const queue = callbacks
      callbacks = []
      queue.forEach(fn => fn(now))
    }
  })
}

const frame = (page, time) => page.evaluate(ms => window.renderAt(ms), time)
const click = (page, id) => page.locator('#' + id).evaluate(button => button.click())
const hud = (page, id) => page.locator('#' + id).textContent()
const shot = (page, file) => page.screenshot({ path: resolve(out, file + '.png'), fullPage: true })
const log = async (page, id) => {
  const promised = page.waitForEvent('download')
  await click(page, id)
  const downloaded = await promised
  const file = await downloaded.path()
  return JSON.parse(await readFile(file, 'utf8'))
}
const json = (file, data) => writeFile(resolve(out, file + '.json'), JSON.stringify(data, null, 2) + '\n')

async function captures() {
  const page = await browser.newPage({ viewport: view, deviceScaleFactor: 1, acceptDownloads: true })
  try {
    await installRoutes(page)
    await clock(page)
    await page.goto(baseUrl)
    await page.locator('#viewport canvas').waitFor()
    await frame(page, 0)
    strictEqual(await hud(page, 'stage'), 'IDLE')
    strictEqual(await hud(page, 'gate-state'), 'HIDDEN')
    strictEqual(await hud(page, 'glass'), 'SHIELD OPAQUE')
    await click(page, 'start')
    await frame(page, 2100)
    strictEqual(await hud(page, 'gate-state'), 'OPEN')
    assert(await page.locator('#world').isDisabled())
    assert(await page.locator('#pause').isHidden())
    await shot(page, '01-limited-clear')
    await frame(page, 2800)
    strictEqual(await hud(page, 'gate-state'), 'HIDDEN')
    await shot(page, '02-limited-opaque')
    await click(page, 'debug')
    await frame(page, 2800)
    strictEqual(await hud(page, 'gate-state'), 'OPEN')
    await click(page, 'pause')
    await frame(page, 3800)
    strictEqual(await hud(page, 'elapsed'), '02.80 s')
    await click(page, 'pause')
    await click(page, 'limited')
    await frame(page, 8000)
    await click(page, 'depart')
    await frame(page, 12600)
    strictEqual(await hud(page, 'gate-state'), 'HIDDEN')
    await shot(page, '03-limited-corridor')
    await click(page, 'debug')
    await frame(page, 12600)
    await shot(page, '04-debug-cutaway')
    await click(page, 'limited')
    await frame(page, 18200)
    assert((await hud(page, 'result')).includes('Success'))
    await shot(page, '05-limited-success')
    const agentLog = await log(page, 'agent-log')
    await click(page, 'debug')
    await frame(page, 18200)
    const truthLog = await log(page, 'research-log')
    await json('world-a-success.agent', agentLog)
    await json('world-a-success.replay', truthLog)

    await click(page, 'reset')
    await click(page, 'limited')
    await frame(page, 18200)
    await click(page, 'start')
    await frame(page, 18200)
    await click(page, 'depart')
    await frame(page, 25300)
    assert((await hud(page, 'result')).includes('Collision'))
    await shot(page, '06-limited-collision')
    await click(page, 'debug')
    await frame(page, 25300)
    await json('world-a-collision.replay', await log(page, 'research-log'))
    await click(page, 'reset')
    await page.selectOption('#world', 'world-b-1')
    await page.selectOption('#condition', 'known')
    await click(page, 'start')
    await frame(page, 25300)
    assert(await page.locator('#depart').isDisabled())
    await frame(page, 36600)
    await click(page, 'depart')
    await frame(page, 47600)
    assert((await hud(page, 'result')).includes('Success'))
    await json('world-b-success.replay', await log(page, 'research-log'))
    await click(page, 'reset')
    await click(page, 'start')
    await frame(page, 82500)
    assert((await hud(page, 'result')).includes('Timeout'))
    await json('world-b-timeout.replay', await log(page, 'research-log'))

    await page.setContent('<div id="viewport" style="width:960px;height:540px"></div>')
    await page.addScriptTag({ content: audits[0].output.find(item => item.type === 'chunk').code })
    const report = await page.evaluate(() => TemporalAudit.run())
    for (const [key, check] of Object.entries(report)) if (key !== 'geometry') strictEqual(check, true, key)
    const deterministicReplay = await page.evaluate(data => TemporalAudit.verifyReplay(data), truthLog)
    await json('browser-audit', { ...report, deterministicReplay, errors })
    assert(report.geometry.roomOpenSightline)
    assert(report.geometry.roomShieldedSightline)
    assert(report.geometry.routeAudit.every(p => !p.eyeIntersectsWall))
    assert(report.geometry.routeAudit.filter(p => p.segment === 'C').every(p => p.visibleProbes === 0))
    assert(report.geometry.routeAudit.at(-1).visibleProbes > 0)
    assert(deterministicReplay)
  } finally {
    await page.close()
  }
}

async function demo() {
  const context = await browser.newContext({ viewport: { width: 1152, height: 800 },
    recordVideo: { dir: out, size: { width: 1152, height: 800 } } })
  const page = await context.newPage()
  const video = page.video()
  try {
    await installRoutes(page)
    await clock(page)
    await page.goto(baseUrl)
    await page.locator('#viewport canvas').waitFor()
    const wait = ms => new Promise(done => setTimeout(done, ms))
    const runTo = async (start, end, rate = 1) => {
      const wall = performance.now()
      for (let t = start; t < end;) {
        await frame(page, t)
        const next = Math.max(t + 32, start + Math.round((performance.now() - wall) * rate) + 32)
        await wait(Math.max(0, (next - start) / rate - (performance.now() - wall)))
        t = next
      }
      await frame(page, end)
    }
    await frame(page, 0)
    await wait(1000)
    await click(page, 'start')
    await runTo(0, 7000, 1.25)
    await click(page, 'depart')
    await runTo(7000, 9800)
    await click(page, 'debug')
    await runTo(9800, 12700)
    await click(page, 'limited')
    await runTo(12700, 17000)
    strictEqual(await hud(page, 'viewport-status'), 'SUCCESS')
    await runTo(17000, 18800)
  } finally {
    await context.close()
  }
  await video.saveAs(resolve(out, 'temporal-gate-demo.webm'))
  await video.delete()
}

try {
  await captures()
  if (!process.argv.includes('--screenshots-only')) await demo()
  strictEqual(errors.length, 0, errors.join('\n'))
  console.log('Production Chromium smoke test, pixel and replay checks passed.')
} finally {
  await browser.close()
}
