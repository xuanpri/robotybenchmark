import { readFile, writeFile } from 'node:fs/promises'
import { build } from 'vite'

const result = await build({
  configFile: false,
  logLevel: 'error',
  build: { write: false, lib: { entry: 'src/ui/play.ts', name: 'TemporalGatePlay', formats: ['iife'] } },
})
const files = (Array.isArray(result) ? result[0] : result).output
const css = files.find(file => file.type === 'asset' && file.fileName.endsWith('.css'))
const js = files.find(file => file.type === 'chunk')
if (!css || !js) throw new Error('Expected a single bundled scene script and stylesheet')

const markup = await readFile(new URL('../src/ui/play.html', import.meta.url), 'utf8')
const fontLicense = await readFile(new URL('../src/ui/fonts/OFL.txt', import.meta.url), 'utf8')
const fragment = '<!-- Embedded font license\n' + fontLicense + '\n-->\n<style>\n' + css.source + '\n</style>\n' + markup +
  '<script>\n' + js.code.replace(/<\/script/gi, '<\\/script') + '\n</script>\n'
if (Buffer.byteLength(fragment) >= 1_000_000) throw new Error('Inline scene must fit within 1 MB')

const standalone = `<!doctype html>
<html lang="zh-CN">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>Temporal Gate · 3D 交互场景</title>
<style>
:root { color-scheme: dark; --foreground: #edf3f7; --muted-foreground: #aabcc9; --popover: #162733; --popover-foreground: #e9f3f5; }
body { background: #0b121a; margin: clamp(12px, 3vw, 38px) auto; width: min(100% - 24px, 1050px); font: 15px system-ui, sans-serif; }
.btn, .form-select { border: 1px solid #405764; border-radius: 6px; padding: 8px 11px; color: inherit; background: #1a2936; font: inherit; }
.btn-primary, .btn[aria-pressed=true] { color: #071e22; background: #8be1d6; border-color: #8be1d6; }
.btn:disabled, .form-select:disabled { opacity: .46; }
.text-small { font-size: 13px; }
</style>
</head>
<body>
${fragment}</body>
</html>
`
await writeFile(new URL('../play.html', import.meta.url), standalone)
if (process.argv[2]) await writeFile(process.argv[2], fragment)
console.log('Built standalone play.html' + (process.argv[2] ? ' and inline 3D scene' : ''))
