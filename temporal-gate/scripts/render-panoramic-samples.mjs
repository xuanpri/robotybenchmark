import assert from 'node:assert/strict'
import { mkdir, writeFile } from 'node:fs/promises'
import { chromium } from 'playwright'

const executablePath = process.argv[2]
const source = new URL('../exports/Cross-3-Validation/index.html', import.meta.url)
const out = new URL('../evidence/panoramic-readability-check/', import.meta.url)
const fixtures = [
  ['01_D3_closed_0pct.png', 5500, 'CLOSED', 0],
  ['02_D3_opening_50pct.png', 1250, 'OPENING', .5],
  ['03_D3_near_threshold_84pct.png', 2100, 'OPENING', .84],
  ['04_D3_open_100pct.png', 3000, 'OPEN', 1],
  ['05_D3_closing_50pct.png', 4750, 'CLOSING', .5],
]
const png = url => Buffer.from(url.split(',')[1], 'base64')
function checkDimensions(url, width, height) {
  const bytes = png(url)
  assert.equal(bytes.readUInt32BE(16), width)
  assert.equal(bytes.readUInt32BE(20), height)
  return bytes
}

const browser = await chromium.launch({ executablePath,
  args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'] })
try {
  const page = await browser.newPage({ offline: true, viewport: { width: 1440, height: 1000 } })
  const errors = []
  page.on('pageerror', error => errors.push(error.message))
  await page.goto(source.href)
  await page.waitForFunction(() => Boolean(window.cross3Review?.capturePanoramicSample))
  const samples = await page.evaluate(phases => phases.map(phase => window.cross3Review.capturePanoramicSample(phase)),
    fixtures.map(([, phase]) => phase))
  const images = samples.map(({ d3, imageUrl }, i) => {
    const [, phaseMs, phaseName, ratio] = fixtures[i]
    assert.equal(d3.phaseMs, phaseMs)
    assert.equal(d3.phaseName, phaseName)
    assert.equal(d3.openRatio, ratio)
    return checkDimensions(imageUrl, 1280, 720)
  })
  assert(images[1].equals(images[4]), 'Identical aperture states must not encode motion direction')
  assert.equal(new Set(images.map(image => image.toString('base64'))).size, 4, 'Each distinct aperture should have a distinct image')

  const api = await page.evaluate(() => {
    const { apiSession, captureForApi } = window.cross3Review
    return {
      baseline: apiSession('seed-1', 'P-无遮挡').request(),
      upgraded: apiSession('seed-1', 'P-无遮挡', 'readability').request(),
      opaqueA: captureForApi(3500, 'seed-1', 'P', true, 'readability'),
      inRoom: captureForApi(19600, 'seed-1', 'P', true, 'readability'),
      transit: captureForApi(15000, 'seed-1', 'P', true, 'readability'),
    }
  })
  for (const [request, width] of [[api.baseline, 640], [api.upgraded, 1280]]) {
    const images = request.input[0].content.filter(part => part.type === 'input_image')
    assert.equal(images.length, 1)
    checkDimensions(images[0].image_url, width, width * 9 / 16)
  }
  assert.equal(api.baseline.instructions, api.upgraded.instructions)
  const textParts = request => request.input[0].content.filter(part => part.type === 'input_text')
  assert.deepEqual(textParts(api.baseline), textParts(api.upgraded))
  for (const frame of [api.opaqueA, api.inRoom]) {
    assert.deepEqual(frame.observedGates, ['D1', 'D2', 'D3'])
    checkDimensions(frame.imageUrl, 1280, 720)
  }
  assert.equal(api.transit, null)
  assert.deepEqual(errors, [])

  await mkdir(out, { recursive: true })
  for (const [index, [name]] of fixtures.entries()) {
    const path = new URL(name, out)
    await writeFile(path, images[index])
    console.log(path.pathname)
  }
} finally {
  await browser.close()
}
