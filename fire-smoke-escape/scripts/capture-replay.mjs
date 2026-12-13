import assert from 'node:assert/strict'
import { mkdir, writeFile } from 'node:fs/promises'
import { resolve } from 'node:path'
import { fileURLToPath } from 'node:url'
import { chromium } from 'playwright'
import { build } from 'vite'

const destination = process.argv[2]
if (!destination) throw new Error('Usage: node scripts/capture-replay.mjs <frames directory>')
await mkdir(destination, { recursive: true })
const site = 'http://fire-smoke-replay.test'
const root = fileURLToPath(new URL('../', import.meta.url))
const bundle = await build({
  root, configFile: false, logLevel: 'error',
  build: { write: false, rollupOptions: { input: fileURLToPath(new URL('replay-view.html', import.meta.url)) } },
})
const assets = new Map(bundle.output.map(asset => [asset.fileName, asset]))
const browser = await chromium.launch({
  executablePath: process.env.CHROME_BIN || undefined,
  args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'],
})

try {
  const page = await browser.newPage()
  const errors = []
  page.on('pageerror', error => errors.push(error.message))
  await page.route(`${site}/**`, route => {
    const path = new URL(route.request().url()).pathname.slice(1)
    const asset = assets.get(path)
    return asset ? route.fulfill({
      contentType: path.endsWith('.html') ? 'text/html' : 'application/javascript',
      body: asset.type === 'chunk' ? asset.code : asset.source,
    }) : route.fulfill({ status: 404 })
  })
  await page.goto(`${site}/scripts/replay-view.html`)
  await page.waitForFunction(() => window.fireEscapeReplay)
  const { steps, events, status } = await page.evaluate(() => window.fireEscapeReplay)
  assert.equal(status, 'escaped')
  const frames = []
  async function save(step, phase, inspection, duration) {
    const url = await page.evaluate(({ step, phase, inspection }) =>
      window.fireEscapeReplay.capture(step, phase, inspection), { step, phase, inspection })
    const path = `${String(frames.length).padStart(3, '0')}.png`
    await writeFile(resolve(destination, path), Buffer.from(url.split(',')[1], 'base64'))
    frames.push({ path, duration, step, inspection })
  }

  for (let phase = 0; phase < 10; phase++) await save(0, .65 + phase * .14, true, 140)
  for (const step of steps) {
    const milestone = events.some(event => event.step === step)
    const terminal = step === steps.at(-1)
    await save(step, .65 + step * .38, false, terminal ? 1550 : milestone ? 760 : 380)
  }
  const failed = await page.evaluate(() => window.fireEscapeReplay.smokeFailure())
  assert.equal(failed.outcome, 'smoke_over_limit')
  assert(failed.ppm > failed.limit && failed.step < failed.fireArrival)
  await writeFile(resolve(destination, 'smoke-failure.png'), Buffer.from(failed.url.split(',')[1], 'base64'))
  assert.deepEqual(errors, [])
  await writeFile(resolve(destination, 'timeline.json'), JSON.stringify({ frames, events }, null, 2))
  console.log(`Captured ${frames.length} frames across ${steps.length - 1} actions.`)
} finally {
  await browser.close()
}
