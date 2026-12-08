import { mkdir, readFile, writeFile } from 'node:fs/promises'
import { fileURLToPath } from 'node:url'
import { build } from 'vite'

const markup = await readFile(new URL('../src/cross-3/play.html', import.meta.url), 'utf8')
const entry = fileURLToPath(new URL('../src/cross-3/play.ts', import.meta.url))
const out = new URL('../exports/Cross-3-Validation/', import.meta.url)
const result = await build({
  configFile: false, logLevel: 'error',
  build: { write: false, lib: { entry, name: 'Cross3Run', formats: ['iife'] } },
})
const output = (Array.isArray(result) ? result[0] : result).output
const chunk = output.find(file => file.type === 'chunk')
if (!chunk) throw new Error('Cross-3 replay bundle missing')
const script = '<script>' + chunk.code.replace(/<\/script/gi, '<\\/script') + '</script>'
await mkdir(out, { recursive: true })
await writeFile(new URL('index.html', out), markup.replace('<script type="module" src="./play.ts"></script>', () => script))
console.log('Built exports/Cross-3-Validation/index.html')
