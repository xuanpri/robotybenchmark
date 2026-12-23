import { createRequire } from 'node:module'
import { fileURLToPath } from 'node:url'

const require = createRequire(new URL('../../temporal-gate/package.json', import.meta.url))
const { build } = require('esbuild')
const { chromium } = require('playwright')
const entry = fileURLToPath(new URL('../fixtures/browser.ts', import.meta.url))
const result = await build({
  entryPoints: [entry], bundle: true, write: false, format: 'iife', platform: 'browser',
  globalName: 'conformance', nodePaths: [fileURLToPath(new URL('../../temporal-gate/node_modules', import.meta.url))],
})
const browser = await chromium.launch({
  args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'],
})
try {
  const page = await browser.newPage({ viewport: { width: 960, height: 540 } })
  await page.route('**/*', route => route.abort())
  await page.setContent('<main id="viewport" style="width:960px;height:540px"></main>')
  await page.addScriptTag({ content: result.outputFiles[0].text })
  const checks = await page.evaluate(() => window.conformance.checkBrowser(document.querySelector('#viewport')))
  console.log(JSON.stringify({ status: 'passed', chromium: browser.version(), ...checks }, null, 2))
} finally {
  await browser.close()
}
