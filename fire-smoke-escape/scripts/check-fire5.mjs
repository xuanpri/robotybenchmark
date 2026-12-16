import assert from 'node:assert/strict'
import { mkdir, writeFile } from 'node:fs/promises'
import { dirname, resolve } from 'node:path'
import { chromium } from 'playwright'

const frames = process.argv[2]
assert(frames, 'Usage: node scripts/check-fire5.mjs <frames directory> [comparison PNG]')
const comparison = resolve(process.argv[3] ?? 'evidence/fire5-view-comparison.png')
const browser = await chromium.launch({
  executablePath: process.env.CHROME_BIN || undefined,
  args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'],
})
const cases = [
  { side: 'a', exit: [10, 1], turn: 'TURN_RIGHT', bend: 'TURN_LEFT', door: 'D1' },
  { side: 'b', exit: [2, 1], turn: 'TURN_LEFT', bend: 'TURN_RIGHT', door: 'D2' },
]
const writePng = (path, url) => writeFile(path, Buffer.from(url.split(',')[1], 'base64'))

try {
  const page = await browser.newPage()
  const errors = []
  page.on('pageerror', error => errors.push(error.message))
  page.on('console', message => { if (message.type() === 'error') errors.push(message.text()) })
  const observe = () => page.evaluate(() => {
    const [first, overview, text] = window.fireSmokeEscape.observe().messages[1].content
    return { first: first.image_url.url, overview: overview.image_url.url, state: JSON.parse(text.text) }
  })
  const act = action => page.locator(`button[data-action="${action}"]`).click()
  const snapshots = []
  for (const { side, exit, turn, bend, door } of cases) {
    await page.goto(new URL(`../evidence/play.html?layout=fire5-${side}&animate=0`, import.meta.url).href)
    await page.waitForFunction(() => Boolean(window.fireSmokeEscape))
    assert.equal(await page.locator('#location').innerText(), 'FIRE5 · EMERGENCY WAYFINDING')
    const waiting = [await observe()]
    for (let i = 1; i <= 7; i++) {
      await act('WAIT')
      waiting.push(await observe())
    }
    assert.deepEqual(waiting[6].state.ventilation.openDoors, [])
    assert.deepEqual(waiting[7].state.ventilation.openDoors, [door])
    snapshots.push(waiting)

    await page.locator('#reset').click()
    for (const action of [turn, ...Array(4).fill('MOVE_FORWARD'), bend, ...Array(4).fill('MOVE_FORWARD')]) {
      await act(action)
    }
    const terminal = (await observe()).state
    assert.equal(terminal.step, 10)
    assert.equal(terminal.outcome, 'escaped')
    assert.deepEqual(terminal.current.position, exit)

    await page.locator('#reset').click()
    for (const action of [bend, ...Array(4).fill('MOVE_FORWARD'), turn, ...Array(2).fill('MOVE_FORWARD')]) {
      await act(action)
    }
    const failed = (await observe()).state
    assert.equal(failed.step, 8)
    assert.equal(failed.outcome, 'smoke_over_limit')
  }
  assert.deepEqual(errors, [])
  const [a, b] = snapshots
  assert.notEqual(a[0].first, b[0].first)
  for (let i = 0; i < 7; i++) assert.equal(a[i].overview, b[i].overview, `Overview differed early at step ${i}`)
  assert.notEqual(a[7].overview, b[7].overview)
  await mkdir(frames, { recursive: true })
  await Promise.all([
    writePng(resolve(frames, '00-first-person-a.png'), a[0].first),
    writePng(resolve(frames, '00-first-person-b.png'), b[0].first),
    writePng(resolve(frames, '00-overview.png'), a[0].overview),
  ])

  const composite = await page.evaluate(async panels => {
    const canvas = document.createElement('canvas')
    canvas.width = 1420
    canvas.height = 1010
    const draw = canvas.getContext('2d')
    draw.fillStyle = '#111b20'
    draw.fillRect(0, 0, canvas.width, canvas.height)
    draw.fillStyle = '#eef6ef'
    draw.font = '740 32px system-ui, sans-serif'
    draw.fillText('Fire5 · Emergency Wayfinding', 24, 46)
    for (const [index, { title, src }] of panels.entries()) {
      const x = 24 + (index % 2) * 698
      const y = 65 + Math.floor(index / 2) * 467
      draw.fillStyle = '#23353b'
      draw.fillRect(x, y, 674, 452)
      draw.fillStyle = '#e5f2ed'
      draw.font = '700 16px system-ui, sans-serif'
      draw.fillText(title, x + 13, y + 26)
      const image = new Image()
      image.src = src
      await image.decode()
      const scale = Math.min(670 / image.width, 410 / image.height)
      const width = image.width * scale
      draw.drawImage(image, x + (674 - width) / 2, y + 36, width, image.height * scale)
    }
    return canvas.toDataURL('image/png')
  }, [
    { title: 'CASE 1   /   FIRST PERSON   /   STEP 0', src: a[0].first },
    { title: 'CASE 2   /   FIRST PERSON   /   STEP 0', src: b[0].first },
    { title: 'CASE 1   /   OVERVIEW   /   D1 OPEN AT STEP 7', src: a[7].overview },
    { title: 'CASE 2   /   OVERVIEW   /   D2 OPEN AT STEP 7', src: b[7].overview },
  ])
  await mkdir(dirname(comparison), { recursive: true })
  await writePng(comparison, composite)
  console.log('Verified matched overviews through step 6, distinct signs and step 7 smoke, both escapes at step 10, and both wrong routes failing from smoke at step 8.')
} finally {
  await browser.close()
}
