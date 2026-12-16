import assert from 'node:assert/strict'
import { mkdir, readFile, writeFile } from 'node:fs/promises'
import { resolve } from 'node:path'
import { fileURLToPath } from 'node:url'
import { chromium } from 'playwright'
import { build } from 'vite'

const destination = process.argv[2]
if (!destination) throw new Error('Usage: node scripts/capture-expanded-replay.mjs <frames directory> [--fire2 | --fire3 | --fire4 | --fire5-case1=<trial JSON>]')
const fire2 = process.argv.includes('--fire2')
const fire3 = process.argv.includes('--fire3')
const fire4 = process.argv.includes('--fire4')
const fire5Trial = process.argv.slice(3).find(arg => arg.startsWith('--fire5-case1='))
assert([fire2, fire3, fire4, fire5Trial].filter(Boolean).length <= 1, 'Select one replay layout')
const recorded = fire5Trial ? JSON.parse(await readFile(fire5Trial.slice('--fire5-case1='.length), 'utf8')) : undefined
if (recorded) {
  assert.equal(recorded.hazardSide, 'A')
  assert.equal(recorded.outcome, 'escaped')
  assert.equal(recorded.end.exit, 'EXIT_B')
  assert.equal(recorded.actions.length, recorded.end.step)
}
await mkdir(destination, { recursive: true })
const root = fileURLToPath(new URL('../', import.meta.url))
const bundle = await build({
  root, configFile: false, logLevel: 'error',
  build: { write: false, lib: { entry: fileURLToPath(new URL('../src/scenario.ts', import.meta.url)), formats: ['es'] } },
})
const entry = [bundle].flat().flatMap(result => result.output).find(asset => asset.type === 'chunk' && asset.isEntry)
assert(entry, 'The replay planner did not produce an entry module')
const { auditScenario, createExpanded, createFire2, createFire3, createFire4, createFire5 } = await import('data:text/javascript;base64,' + Buffer.from(entry.code).toString('base64'))
const world = recorded ? createFire5('A') : fire4 ? createFire4('A') : fire3 ? createFire3() : fire2 ? createFire2() : createExpanded()
const oracle = auditScenario(world)
const actions = recorded?.actions ?? oracle.oracle.actions
const exitEvent = { step: actions.length, label: 'EXIT B' }
const events = recorded ? [
  { step: 0, label: 'FOLLOW EXIT B' },
  { step: world.ventilation.doors.D1, label: 'D1 OPENS' },
  exitEvent,
] : fire3 || fire4 ? [
  { step: 0, label: 'A BURNING' },
  { step: oracle.oracle.actions.indexOf('TURN_RIGHT') + 1, label: 'TURN TO B' },
  exitEvent,
] : [
  { step: 0, label: 'START' },
  { step: oracle.chokeArrival, label: fire2 ? 'REACH JUNCTION' : 'PASS' },
  { step: world.fireArrival.get(world.choke.join(',')), label: fire2 ? 'JUNCTION BURNS' : 'CHOKE CLOSES' },
  { step: world.fireArrival.get(world.decoyCutoff.join(',')), label: 'A ROUTE CUT' },
  exitEvent,
].sort((a, b) => a.step - b.step)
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
  const url = new URL('../evidence/play.html?animate=0', import.meta.url)
  if (fire2 || fire3 || fire4 || recorded) url.searchParams.set('layout', recorded ? 'fire5-a' : fire4 ? 'fire4-a' : world.layout.id)
  await page.goto(url.href)
  await page.waitForFunction(() => Boolean(window.fireSmokeEscape))
  assert.equal(await page.locator('#map-title').innerText(), '3D smoke overview')
  if (fire3) {
    for (const [index, heading] of ['N', 'E', 'S', 'W'].entries()) {
      if (index) await page.locator('button[data-action="TURN_RIGHT"]').click()
      const observed = await page.evaluate(() => {
        const canvas = document.querySelector('#overview canvas')
        const pixels = canvas.getContext('2d').getImageData(0, 0, canvas.width, canvas.height).data
        const xs = [], ys = []
        for (let i = 0; i < pixels.length; i += 4) {
          if (pixels[i] !== 165 || pixels[i + 1] !== 243 || pixels[i + 2] !== 255) continue
          xs.push(i / 4 % canvas.width)
          ys.push(Math.floor(i / 4 / canvas.width))
        }
        if (!xs.length) return 'missing player arrow'
        const [xMin, xMax, yMin, yMax] = [Math.min(...xs), Math.max(...xs), Math.min(...ys), Math.max(...ys)]
        const mean = values => values.reduce((sum, value) => sum + value, 0) / values.length
        // The triangular arrow has wider rows at its base, so the centroid lies opposite its tip.
        if (xMax - xMin > yMax - yMin) return mean(xs) < (xMin + xMax) / 2 ? 'E' : 'W'
        return mean(ys) > (yMin + yMax) / 2 ? 'N' : 'S'
      })
      assert.equal(observed, heading, 'Overview arrow must point in the current heading')
    }
    await page.locator('#reset').click()
  }

  const frames = []
  const intro = await page.evaluate(() => {
    const contents = window.fireSmokeEscape.observe().messages[1].content
    return JSON.parse(contents[2].text)
  })
  for (let step = 0; step <= actions.length; step++) {
    const action = actions[step - 1]
    const reading = step === 0 ? intro : await page.evaluate(decision =>
      window.fireSmokeEscape.decide(JSON.stringify(decision)), {
      action, ...(step === 4 ? { prediction: {
        source_room: world.sourceRoom, spread_interval: world.rules.spreadInterval,
        choke_closure_step: world.fireArrival.get(world.choke.join(',')),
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
  if (recorded) {
    const terminal = frames.at(-1).reading
    assert.equal(terminal.outcome, recorded.outcome)
    assert.deepEqual(terminal.current.position, recorded.end.position)
    assert.equal(terminal.current.smokePpm, recorded.end.smokePpm)
    assert.deepEqual(frames[world.ventilation.doors.D1 - 1].reading.ventilation.openDoors, [])
    assert.deepEqual(frames[world.ventilation.doors.D1].reading.ventilation.openDoors, ['D1'])
  } else {
    assert.equal(peakPpm, oracle.oraclePeakSmokePpm)
  }
  await writeFile(resolve(destination, 'expanded-timeline.json'), JSON.stringify({
    layout: recorded ? `${world.layout.name} · Case 1` : world.layout.name, events, peakPpm, frames,
  }, null, 2))
  console.log(`Recorded ${frames.length} synchronized frames. Exit B at step ${actions.length}.`)
} finally {
  await browser.close()
}
