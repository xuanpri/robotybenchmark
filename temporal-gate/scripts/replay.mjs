import { isDeepStrictEqual } from 'node:util'
import { readFile } from 'node:fs/promises'
import { build } from 'vite'

const files = process.argv.slice(2)
if (files.length === 0) throw new Error('Usage: npm run replay -- <researcher-log.json> [...]')

const output = await build({ configFile: false, logLevel: 'error',
  build: { ssr: 'src/core/simulator.ts', write: false, minify: false } })
const source = (Array.isArray(output) ? output[0] : output).output.find(file => file.type === 'chunk').code
const { replay } = await import('data:text/javascript;base64,' + Buffer.from(source).toString('base64'))

for (const file of files) {
  const data = JSON.parse(await readFile(file, 'utf8'))
  const restored = replay(data).researcherLog()
  if (!isDeepStrictEqual(data, restored)) throw new Error('Replay differs from archived trace: ' + file)
  console.log(JSON.stringify({ file, result: restored.result, timeMs: restored.timeMs,
    departedAtMs: restored.departedAtMs, gateAudit: restored.trace.at(-1)?.gateAudit ?? null }))
}
