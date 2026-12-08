import { mkdir, readFile, writeFile } from 'node:fs/promises'
import { fileURLToPath } from 'node:url'
import { build } from 'vite'

const markup = await readFile(new URL('../src/cross-3/preview.html', import.meta.url), 'utf8')
const entry = fileURLToPath(new URL('../src/cross-3/preview.ts', import.meta.url))
const out = new URL('../exports/Cross-3-Art-Review/', import.meta.url)
const result = await build({
  configFile: false,
  logLevel: 'error',
  build: {
    write: false,
    lib: { entry, name: 'Cross3Preview', formats: ['iife'] },
  },
})
const output = (Array.isArray(result) ? result[0] : result).output
const chunk = output.find(file => file.type === 'chunk')
if (!chunk) throw new Error('Cross-3 preview bundle missing')
const script = '<script>' + chunk.code.replace(/<\/script/gi, '<\\/script') + '</script>'
await mkdir(out, { recursive: true })
await writeFile(new URL('index.html', out), markup.replace('<script type="module" src="./preview.ts"></script>', () => script))
console.log('Built exports/Cross-3-Art-Review/index.html')
