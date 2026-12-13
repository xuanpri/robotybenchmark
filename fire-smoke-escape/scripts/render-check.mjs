import assert from 'node:assert/strict'
import { writeFile } from 'node:fs/promises'
import { fileURLToPath } from 'node:url'
import { chromium } from 'playwright'
import { build } from 'vite'
import './export.mjs'

const root = fileURLToPath(new URL('../', import.meta.url))
const site = 'http://fire-escape.test'
const bundle = await build({ root, configFile: false, logLevel: 'error', build: {
  write: false, rollupOptions: { input: fileURLToPath(new URL('../tests/render-fixture.html', import.meta.url)) },
} })
const assets = new Map(bundle.output.map(asset => [asset.fileName, asset]))
const evidence = new URL('../evidence/', import.meta.url)
const preview = new URL('play.html?animate=0', evidence)
const browser = await chromium.launch({
  executablePath: process.env.CHROME_BIN || undefined,
  args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'],
})

try {
  const page = await browser.newPage({ viewport: { width: 1440, height: 900 } })
  const errors = []
  page.on('pageerror', error => errors.push(error.message))
  page.on('console', message => { if (message.type() === 'error') errors.push(message.text()) })
  await page.route(`${site}/**`, route => {
    const path = new URL(route.request().url()).pathname.slice(1)
    const asset = assets.get(path)
    return asset ? route.fulfill({
      contentType: path.endsWith('.html') ? 'text/html' : 'application/javascript',
      body: asset.type === 'chunk' ? asset.code : asset.source,
    }) : route.fulfill({ status: 404 })
  })
  await page.goto(`${site}/tests/render-fixture.html`)
  await page.waitForFunction(() => Boolean(window.renderFixture))
  const fixture = await page.evaluate(() => window.renderFixture)
  assert.deepEqual(fixture.occludedSource, [])
  assert.deepEqual(fixture.occludedWall, [])
  assert.deepEqual(fixture.openDoorSource, [fixture.source])
  assert(fixture.sourceHiddenOnMap)
  await writeFile(new URL('03-visible-flame.png', evidence), Buffer.from(fixture.visibleFire.split(',')[1], 'base64'))

  await page.goto(preview.href)
  await page.waitForFunction(() => Boolean(window.fireSmokeEscape))
  await page.screenshot({ path: fileURLToPath(new URL('01-service-annex.png', evidence)), fullPage: true })
  const observation = await page.evaluate(() => window.fireSmokeEscape.observe())
  assert.equal(observation.messages[1].content.length, 3)
  for (const frame of observation.messages[1].content.slice(0, 2)) {
    assert.match(frame.image_url.url, /^data:image\/png;base64,/)
    assert(frame.image_url.url.length > 5000)
  }
  assert.match(observation.messages[1].content[2].text, /Smoke Concentration/)
  assert.equal(JSON.parse(observation.messages[1].content[2].text).smokeLimitPpm, 360)
  assert.doesNotMatch(observation.messages[0].content, /Fire started in R/)
  await page.locator('#show-agent').uncheck()
  const masked = await page.evaluate(() => window.fireSmokeEscape.observe())
  assert.notEqual(masked.messages[1].content[1].image_url.url, observation.messages[1].content[1].image_url.url)
  assert.equal(JSON.parse(masked.messages[1].content[2].text).current.position, undefined)
  await page.locator('#show-agent').check()
  await page.locator('#mode').selectOption('oracle')
  assert.match(await page.locator('#rules').innerText(), /Fire started in R2/)
  await page.locator('#mode').selectOption('induced')

  for (const [index, action] of fixture.actions.entries()) {
    await page.evaluate(decision => window.fireSmokeEscape.decide(JSON.stringify(decision)),
      { action, ...(index === 3 ? { prediction: fixture.prediction } : {}) })
  }
  const metrics = await page.evaluate(() => window.fireSmokeEscape.metrics())
  assert.deepEqual(metrics, {
    escape_success: true, failure_reason: 'none', decoy_trap_triggered: false,
    source_localization_acc: true, rate_induction_error: 0, choke_closure_error: null,
  })
  await page.screenshot({ path: fileURLToPath(new URL('02-exit-b.png', evidence)), fullPage: true })

  await page.locator('#reset').click()
  const smokeFailure = [...fixture.actions.slice(0, 9), 'WAIT', 'WAIT']
  for (const [index, action] of smokeFailure.entries()) {
    await page.evaluate(decision => window.fireSmokeEscape.decide(JSON.stringify(decision)),
      { action, ...(index === 3 ? { prediction: fixture.prediction } : {}) })
  }
  assert.equal(await page.locator('#status').innerText(), 'SMOKE OVER LIMIT')
  assert.equal(await page.locator('#ppm').innerText(), '365')
  assert.equal(await page.evaluate(() => window.fireSmokeEscape.metrics().failure_reason), 'smoke_over_limit')

  await page.locator('#layout').selectOption('1')
  assert.equal(await page.locator('#location').innerText(), 'SWITCHGEAR WING')
  await page.locator('button[data-action="WAIT"]').click()
  assert.equal(await page.locator('#step').innerText(), 'STEP 01')
  await page.locator('#reset').click()
  assert.equal(await page.locator('#step').innerText(), 'STEP 00')

  await page.locator('#layout').selectOption('airflow')
  assert.equal(await page.locator('#airflow-window').innerText(), 'Closed')
  assert.equal(await page.locator('#airflow-wind').innerText(), 'Still air')
  for (let index = 1; index <= 5; index++) await page.locator('button[data-action="MOVE_FORWARD"]').click()
  assert.equal(await page.locator('#airflow-window').innerText(), 'Open')
  assert.equal(await page.locator('#airflow-wind').innerText(), 'Toward west · 1')
  assert.equal(await page.locator('#airflow-doors').innerText(), 'D2')
  const ventilated = await page.evaluate(() => window.fireSmokeEscape.observe())
  assert.deepEqual(JSON.parse(ventilated.messages[1].content[2].text).ventilation, {
    windowOpen: true, wind: { toward: 'west', strength: 1 }, openDoors: ['D2'],
  })
  await page.screenshot({ path: fileURLToPath(new URL('06-airflow-window.png', evidence)), fullPage: true })
  assert.deepEqual(errors, [])
  console.log('Headless WebGL passed: fire occlusion, 2-image observations, map ablation, probe, smoke failure, and escape.')
} finally {
  await browser.close()
}
