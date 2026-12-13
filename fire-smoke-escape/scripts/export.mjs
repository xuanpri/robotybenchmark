import { mkdir, readFile, writeFile } from 'node:fs/promises'

const dist = new URL('../dist/', import.meta.url)
const evidence = new URL('../evidence/', import.meta.url)
let html = await readFile(new URL('index.html', dist), 'utf8')
const script = /<script type="module" crossorigin src="\/([^"]+)"><\/script>/
const style = /<link rel="stylesheet" crossorigin href="\/([^"]+)">/
const assets = await Promise.all([script, style].map(pattern => {
  const entry = html.match(pattern)
  if (!entry) throw new Error('Expected a single bundled entry in dist/index.html')
  return readFile(new URL(entry[1], dist), 'utf8')
}))
html = html.replace(script, () => '<script type="module">' + assets[0].replace(/<\/script/gi, '<\\/script') + '</script>')
html = html.replace(style, () => '<style>' + assets[1] + '</style>')
await mkdir(evidence, { recursive: true })
await writeFile(new URL('play.html', evidence), html)
