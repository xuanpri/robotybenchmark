import { strict as assert } from 'node:assert'
import { createHash } from 'node:crypto'
import { mkdir, readFile, writeFile } from 'node:fs/promises'
import { resolve } from 'node:path'
import { chromium } from 'playwright'
import { build } from 'vite'

const root = resolve('evidence', 'api-world-a-v2-review')
await mkdir(resolve(root, 'frames'), { recursive: true })
const protocolBuild = await build({ configFile: false, logLevel: 'error',
  build: { ssr: 'src/interface/api-pilot.ts', write: false, minify: false } })
const output = (Array.isArray(protocolBuild) ? protocolBuild[0] : protocolBuild).output
const encoded = Buffer.from(output.find(item => item.type === 'chunk').code).toString('base64')
const protocol = await import('data:text/javascript;base64,' + encoded)
const { pilotConditions, pilotTurn, sampleTimes, trialsPerCondition } = protocol
const phaseOffsetMs = 11000
const demos = {
  firstRequest: { afterMs: null, throughMs: 0, turn: 1 },
  closingWindow: { afterMs: 1500, throughMs: 3500, turn: 2 },
  reopeningWindow: { afterMs: 3500, throughMs: 5500, turn: 3 },
}
const times = Object.values(demos).flatMap(({ afterMs, throughMs }) => sampleTimes(afterMs, throughMs))
const framePath = (view, ms) => 'frames/' + view + '-' + String(ms).padStart(5, '0') + '.png'

function indexPng(png) {
  const raw = Buffer.from(png.split(',')[1], 'base64')
  assert.equal(raw.readUInt32BE(16), 960)
  assert.equal(raw.readUInt32BE(20), 540)
  return raw
}

const frameBuild = await build({ configFile: false, logLevel: 'error',
  build: { write: false, lib: { entry: 'scripts/pilot-review-frames.ts', name: 'PilotFrame', formats: ['iife'] } } })
const frameBundle = (Array.isArray(frameBuild) ? frameBuild[0] : frameBuild).output.find(item => item.type === 'chunk').code
const browser = await chromium.launch({ executablePath: process.env.CHROME_BIN || undefined,
  args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'] })
const frames = []
const calibration = []
const errors = []
try {
  const page = await browser.newPage({ viewport: { width: 1000, height: 600 } })
  page.on('pageerror', error => errors.push(error.message))
  page.on('console', message => {
    if (message.type() === 'error' || /WebGL:|GL_INVALID/.test(message.text())) errors.push(message.text())
  })
  await page.setContent('<div id="frame-host" style="width:960px;height:540px"></div>')
  await page.addScriptTag({ content: frameBundle })
  await page.evaluate(() => { window.capture = PilotFrame.createFrameCapture() })
  const render = (time, phase) => page.evaluate(({ time, phase }) => window.capture(time, phase), { time, phase })
  for (const timeMs of times) {
    for (const [camera, png] of Object.entries(await render(timeMs, phaseOffsetMs))) {
      const path = framePath(camera, timeMs)
      const raw = indexPng(png)
      await writeFile(resolve(root, path), raw)
      frames.push({ camera, timeMs, path, sha256: createHash('sha256').update(raw).digest('hex') })
    }
  }

  // Compare identical positions and lighting with genuinely different underlying gate states.
  const hiddenOpen = await render(2500, 0)
  const hiddenClosed = await render(2500, 6500)
  for (const camera of ['overview', 'first-person']) {
    assert.equal(hiddenOpen[camera], hiddenClosed[camera], camera + ' leaks hidden gate phase in its pixels')
  }
  const previous = new Map()
  for (const percent of [25, 50, 75]) {
    for (const [camera, png] of Object.entries(await render(0, percent * 20))) {
      assert.notEqual(png, previous.get(camera), camera + ' did not show a change in the gate geometry')
      previous.set(camera, png)
      const raw = indexPng(png)
      const path = 'frames/gauge-' + camera + '-' + percent + '.png'
      await writeFile(resolve(root, path), raw)
      calibration.push({ camera, percent, path })
    }
  }
  assert.deepEqual(errors, [])
} finally {
  await browser.close()
}

const conditions = Object.fromEntries(Object.keys(pilotConditions).map(id => {
  const requests = Object.fromEntries(Object.entries(demos).map(([name, demo]) => {
    const messages = pilotTurn(id, phaseOffsetMs, demo.turn, demo.afterMs, demo.throughMs, framePath)
    const images = messages.flatMap(message => Array.isArray(message.content)
      ? message.content.filter(part => part.type === 'image_url') : [])
    assert.equal(images.length, pilotConditions[id].camera ? sampleTimes(demo.afterMs, demo.throughMs).length : 0)
    const serialized = JSON.stringify(messages)
    assert.equal(serialized.includes('actual motion schedule'), pilotConditions[id].rules && demo.afterMs === null)
    assert(!/[^\x00-\x7F]/.test(serialized))
    return [name, { messages }]
  }))
  return [id, { ...pilotConditions[id], ...requests }]
}))
const manifest = {
  protocolVersion: protocol.pilotVersion,
  status: 'INPUT_REVIEW_ONLY',
  model: 'gpt-6.2-sol', apiBase: 'https://home.conc.tech:9999', providerRequestsSent: 0,
  transparentSampleIntervalMs: protocol.sampleIntervalMs,
  opaqueSampling: 'first and last opaque instants of each window',
  waitStepMs: protocol.waitStepMs, minWaitMs: protocol.minWaitMs, maxWaitMs: protocol.maxWaitMs,
  maxTurns: protocol.maxTurns, imageLimit: protocol.modelImageLimit,
  maxImagesPerDecision: 1 + sampleTimes(0, (protocol.maxTurns - 1) * protocol.maxWaitMs).length,
  trialsPerCondition, totalProposedTrials: trialsPerCondition * Object.keys(conditions).length,
  demos, conditions, frames, calibration,
  researchChecks: { hiddenPixelsIndependentOfGatePhase: true, distinctVisibleCalibrationRatios: [0.25, 0.5, 0.75] },
  imageEncoding: 'For the live API replace each image_url.url local path with data:image/png;base64,<bytes>',
}
await writeFile(resolve(root, 'input-manifest.json'), JSON.stringify(manifest, null, 2) + '\n')
const template = await readFile(new URL('./pilot-review.html', import.meta.url), 'utf8')
await writeFile(resolve(root, 'review.html'), template.replace('/* INPUT_MANIFEST */', () =>
  JSON.stringify(manifest).replace(/</g, '\\u003c')))
console.log('Verified six conditions, state-matched camera views and hidden pixel isolation. Model API requests: 0.')
