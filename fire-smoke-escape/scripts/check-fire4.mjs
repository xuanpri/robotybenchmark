import assert from 'node:assert/strict'
import { createHash } from 'node:crypto'
import { mkdir, writeFile } from 'node:fs/promises'
import { resolve } from 'node:path'
import { chromium } from 'playwright'

const output = resolve(process.argv[2] ?? 'evidence/fire4-view-comparison.png')
const captureDir = process.argv.slice(3).find(arg => arg.startsWith('--input-frames='))?.slice('--input-frames='.length)
const browser = await chromium.launch({
  executablePath: process.env.CHROME_BIN || undefined,
  args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'],
})
const captures = []
try {
  const page = await browser.newPage()
  const errors = []
  page.on('pageerror', error => errors.push(error.message))
  page.on('console', message => { if (message.type() === 'error') errors.push(message.text()) })
  for (const [side, route] of [
    ['a', ['TURN_RIGHT', 'MOVE_FORWARD', 'MOVE_FORWARD', 'MOVE_FORWARD', 'TURN_LEFT']],
    ['b', ['TURN_LEFT', 'MOVE_FORWARD', 'MOVE_FORWARD', 'MOVE_FORWARD', 'TURN_RIGHT']],
  ]) {
    const preview = new URL(`../evidence/play.html?layout=fire4-${side}&animate=0`, import.meta.url)
    await page.goto(preview.href)
    await page.waitForFunction(() => Boolean(window.fireSmokeEscape))
    assert.equal(await page.locator('#location').innerText(), 'FIRE4 · OFFSET JUNCTION')
    const input = await page.evaluate(() => window.fireSmokeEscape.observe())
    const parts = input.messages[1].content
    const reading = JSON.parse(parts[2].text)
    assert.equal(reading.step, 0)
    assert.equal(reading.current.smokePpm, 0)
    captures.push({ first: parts[0].image_url.url, overview: parts[1].image_url.url })

    for (const action of [...route, 'MOVE_FORWARD', 'MOVE_FORWARD', 'MOVE_FORWARD']) {
      await page.locator(`button[data-action="${action}"]`).click()
    }
    const exit = await page.evaluate(() => window.fireSmokeEscape.observe())
    const terminal = JSON.parse(exit.messages[1].content[2].text)
    assert.equal(terminal.step, 8)
    assert.equal(terminal.outcome, 'escaped')
    assert.deepEqual(terminal.current.position, side === 'a' ? [8, 1] : [2, 1])
  }
  assert.deepEqual(errors, [])
  assert(captures[0].first === captures[1].first, 'The first-person openings should be exactly the same')
  assert(captures[0].overview !== captures[1].overview, 'The panoramas should show different smoke fields')
  if (captureDir) {
    await mkdir(captureDir, { recursive: true })
    for (const [name, url] of [
      ['00-first-person.png', captures[0].first],
      ['00-overview-a.png', captures[0].overview],
      ['00-overview-b.png', captures[1].overview],
    ]) await writeFile(resolve(captureDir, name), Buffer.from(url.split(',')[1], 'base64'))
  }

  const composite = await page.evaluate(async ({ first, a, b }) => {
    const canvas = document.createElement('canvas')
    canvas.width = 1590
    canvas.height = 470
    const ctx = canvas.getContext('2d')
    ctx.fillStyle = '#111b20'
    ctx.fillRect(0, 0, canvas.width, canvas.height)
    ctx.fillStyle = '#eef6ef'
    ctx.font = '750 30px system-ui, sans-serif'
    ctx.fillText('Fire4 · Offset Junction', 22, 41)
    ctx.font = '700 14px ui-monospace, monospace'
    ctx.fillStyle = '#a8c3c6'
    ctx.fillText('STEP 00', 1490, 39)
    const panels = [
      { src: first, title: 'FIRST PERSON · BOTH CASES', caption: 'Same input in both ignition cases' },
      { src: a, title: 'CASE 1 · SMOKE OVERVIEW', caption: 'Fire behind the A bend   ·   Escape via B' },
      { src: b, title: 'CASE 2 · SMOKE OVERVIEW', caption: 'Fire behind the B bend   ·   Escape via A' },
    ]
    for (const [index, panel] of panels.entries()) {
      const x = 22 + 520 * index
      ctx.fillStyle = '#354b51'
      ctx.fillRect(x, 63, 506, 388)
      ctx.fillStyle = '#18262b'
      ctx.fillRect(x + 1, 64, 504, 386)
      ctx.fillStyle = '#e8f2ed'
      ctx.font = '700 14px ui-monospace, monospace'
      ctx.fillText(panel.title, x + 13, 87)
      const image = new Image()
      image.src = panel.src
      await image.decode()
      const scale = Math.min(504 / image.width, 335 / image.height)
      const width = image.width * scale
      const height = image.height * scale
      ctx.drawImage(image, x + (506 - width) / 2, 100 + (335 - height) / 2, width, height)
      ctx.fillStyle = index === 0 ? '#b0c8c7' : '#a2e8d6'
      ctx.font = '650 12px ui-monospace, monospace'
      ctx.fillText(panel.caption, x + 13, 444)
    }
    return canvas.toDataURL('image/png')
  }, { first: captures[0].first, a: captures[0].overview, b: captures[1].overview })

  await mkdir(resolve(output, '..'), { recursive: true })
  await writeFile(output, Buffer.from(composite.split(',')[1], 'base64'))
  const checksum = createHash('sha256').update(Buffer.from(captures[0].first.split(',')[1], 'base64')).digest('hex')
  console.log(`Both eight-step routes passed. First-person PNG shared SHA-256: ${checksum}.`)
} finally {
  await browser.close()
}
