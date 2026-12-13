import assert from 'node:assert/strict'
import { mkdir, writeFile } from 'node:fs/promises'
import { resolve } from 'node:path'
import { fileURLToPath } from 'node:url'
import { chromium } from 'playwright'
import { build } from 'vite'

const destination = process.argv[2]
if (!destination) throw new Error('Usage: node scripts/capture-expanded-replay.mjs <frames directory>')
await mkdir(destination, { recursive: true })
const root = fileURLToPath(new URL('../', import.meta.url))
const bundle = await build({
  root, configFile: false, logLevel: 'error',
  build: { write: false, lib: { entry: fileURLToPath(new URL('../src/scenario.ts', import.meta.url)), formats: ['es'] } },
})
const entry = [bundle].flat().flatMap(result => result.output).find(asset => asset.type === 'chunk' && asset.isEntry)
assert(entry, 'The replay planner did not produce an entry module')
const { auditScenario, createExpanded } = await import('data:text/javascript;base64,' + Buffer.from(entry.code).toString('base64'))
const world = createExpanded()
const oracle = auditScenario(world)
const events = [
  { step: 0, label: 'START' },
  { step: oracle.chokeArrival, label: 'PASS' },
  { step: world.fireArrival.get(world.choke.join(',')), label: 'CHOKE CLOSES' },
  { step: world.fireArrival.get(world.decoyCutoff.join(',')), label: 'A ROUTE CUT' },
  { step: oracle.oracle.arrival, label: 'EXIT B' },
]
assert.equal(oracle.oracleState.outcome, 'escaped')
assert.deepEqual(oracle.oracleState.position, world.layout.exits.EXIT_B)

const browser = await chromium.launch({
  executablePath: process.env.CHROME_BIN || undefined,
  args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'],
})

try {
  const page = await browser.newPage({ viewport: { width: 1440, height: 900 } })
  const errors = []
  page.on('pageerror', error => errors.push(error.message))
  page.on('console', message => { if (message.type() === 'error') errors.push(message.text()) })
  await page.goto(new URL('../evidence/play.html?animate=0', import.meta.url).href)
  await page.waitForFunction(() => Boolean(window.fireSmokeEscape))
  assert.equal(await page.locator('#map-title').innerText(), '3D smoke overview')

  const frames = []
  const intro = await page.evaluate(() => {
    const contents = window.fireSmokeEscape.observe().messages[1].content
    return JSON.parse(contents[2].text)
  })
  for (let step = 0; step <= oracle.oracle.arrival; step++) {
    const action = oracle.oracle.actions[step - 1]
    const reading = step === 0 ? intro : await page.evaluate(decision =>
      window.fireSmokeEscape.decide(JSON.stringify(decision)), {
      action, ...(step === 4 ? { prediction: {
        source_room: world.sourceRoom, spread_interval: world.rules.spreadInterval,
        choke_closure_step: events[2].step,
      } } : {}),
    })
    assert.equal(reading.step, step)
    const urls = await page.evaluate(() => ['#view canvas', '#overview canvas']
      .map(selector => document.querySelector(selector).toDataURL('image/png')))
    const paths = ['first-person', 'smoke-overview'].map(view => `${String(step).padStart(3, '0')}-${view}.png`)
    await Promise.all(paths.map((path, i) =>
      writeFile(resolve(destination, path), Buffer.from(urls[i].split(',')[1], 'base64'))))
    frames.push({ action, paths, reading })
  }
  assert.deepEqual(errors, [])
  assert.deepEqual(await page.evaluate(() => window.fireSmokeEscape.metrics()), {
    escape_success: true, failure_reason: 'none', decoy_trap_triggered: false,
    source_localization_acc: true, rate_induction_error: 0, choke_closure_error: 0,
  })
  const peakPpm = Math.max(...frames.map(frame => frame.reading.current.smokePpm))
  assert.equal(peakPpm, oracle.oraclePeakSmokePpm)
  await writeFile(resolve(destination, 'expanded-timeline.json'), JSON.stringify({
    layout: world.layout.name, events, peakPpm, frames,
  }, null, 2))
  console.log(`Recorded ${frames.length} synchronized frames. Exit B at step ${oracle.oracle.arrival}.`)
} finally {
  await browser.close()
}
