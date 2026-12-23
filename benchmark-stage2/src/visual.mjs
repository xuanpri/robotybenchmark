import { createRequire } from 'node:module'
import { createHash } from 'node:crypto'
import { readFileSync, writeFileSync } from 'node:fs'
import { resolve } from 'node:path'
import { fileURLToPath } from 'node:url'

const root = process.argv[2]
if (!root) throw new Error('Usage: npm run visual -- <pilot-output-directory>')
const require = createRequire(new URL('../../temporal-gate/package.json', import.meta.url))
const { build } = require('esbuild')
const { chromium } = require('playwright')
const source = readFileSync(resolve(root, 'visual-plan.json'))
const { version, evidenceInputDigest, plans } = JSON.parse(source)
if (version !== 1) throw new Error('Unrecognized visual plan format')
const summary = JSON.parse(readFileSync(resolve(root, 'summary.json'), 'utf8'))
const result = await build({
  entryPoints: [fileURLToPath(new URL('./visual-browser.ts', import.meta.url))],
  bundle: true, write: false, format: 'iife', platform: 'browser', globalName: 'visualBenchmark',
  nodePaths: [fileURLToPath(new URL('../../temporal-gate/node_modules', import.meta.url))],
})
const browser = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'] })
const pairs = []
try {
  const page = await browser.newPage({ viewport: { width: 960, height: 540 } })
  await page.route('**/*', route => route.request().url() === 'https://benchmark.test/' ?
    route.fulfill({ contentType: 'text/html', body: '<main id="view" style="width:960px;height:540px"></main>' }) :
    route.abort())
  await page.goto('https://benchmark.test/')
  await page.addScriptTag({ content: result.outputFiles[0].text })
  await page.evaluate(() => { window.checkPair = window.visualBenchmark.cameraAudit(document.querySelector('#view')) })
  for (const [i, plan] of plans.entries()) {
    const report = await page.evaluate(value => window.checkPair(value), plan)
    pairs.push(report)
    console.log(`[${i + 1}/${plans.length}] ${report.pairId.slice(0, 15)} ${report.status} ${report.reasons.join(', ')}`)
  }
  const visualWorlds = 2 * pairs.filter(pair => pair.status === 'VISUAL_VALIDATED').length
  const reasonCounts = {}
  for (const { reasons } of pairs) for (const reason of reasons) reasonCounts[reason] = (reasonCounts[reason] ?? 0) + 1
  const report = {
    version: 1, browser: browser.version(), renderer: 'Three.js 0.178.0 / Chromium SwiftShader',
    planSha256: createHash('sha256').update(source).digest('hex'), evidenceInputDigest,
    eligibility: { ...summary.eligibility, VISUAL_VALIDATED: visualWorlds,
      HEADLESS_VALIDATED: summary.eligibility.HEADLESS_VALIDATED - visualWorlds },
    reasonPairCounts: reasonCounts,
    skippedPatrolWorlds: summary.template.patrol.acceptedWorlds,
    pairs,
  }
  writeFileSync(resolve(root, 'visual-report.json'), JSON.stringify(report, null, 2) + '\n')
  console.log(JSON.stringify({ ...report, pairs: undefined }))
} finally {
  await browser.close()
}
