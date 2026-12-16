// Capture the same Three.js survey view used by the existing scene variants.
const { mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } = require('node:fs')
const { tmpdir } = require('node:os')
const { join } = require('node:path')
const { execFileSync } = require('node:child_process')
const esbuild = require('esbuild')
const puppeteer = require('puppeteer-core')

async function main() {
  const root = process.argv[2] ?? 'results/scene-variants/guarded-candidates-v2'
  const selected = process.argv.slice(3)
  const ids = selected.length ? selected : ['A', 'B', 'C']
  const replays = ids.map(id => JSON.parse(readFileSync(join(root, id, 'replay.json'), 'utf8')))
  const bundle = await esbuild.build({ entryPoints: ['src/video/capture.ts'], bundle: true, globalName: 'ArenaFilm', write: false })
  const browser = await puppeteer.launch({ executablePath: process.env.CHROME_BIN, headless: true,
    args: ['--no-sandbox', '--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'], protocolTimeout: 180_000 })
  const temp = mkdtempSync(join(tmpdir(), 'guarded-candidate-frames-'))
  try {
    const page = await browser.newPage()
    await page.setViewport({ width: 1920, height: 1080, deviceScaleFactor: 1 })
    await page.addScriptTag({ content: bundle.outputFiles[0].text })
    const count = await page.evaluate(replays => {
      const films = replays.map(replay => ArenaFilm.setup(replay, 0, 'omniscient', 'simulation'))
      const width = films.length === 1 ? 960 : 480
      const top = 28, height = width * 9 / 16 + top
      const montage = document.createElement('canvas')
      montage.width = films.length * width
      montage.height = height
      const ctx = montage.getContext('2d', { alpha: false })
      window.drawCandidateFrame = tick => {
        films.forEach((film, i) => {
          film.paint(tick * 3)
          ctx.fillStyle = '#131a20'
          ctx.fillRect(i * width, 0, width, top)
          ctx.font = 'bold 16px sans-serif'
          ctx.fillStyle = '#f4f3ee'
          ctx.fillText(`${replays[i].attempts[0].id} · ${replays[i].attempts[0].stage}`, i * width + 12, 19)
          ctx.drawImage(film.canvas, i * width, top, width, height - top)
        })
        return montage.toDataURL('image/png').split(',')[1]
      }
      return Math.floor(Math.min(...films.map(film => film.count)) / 3)
    }, replays)
    for (let tick = 0; tick < count; tick++) {
      const png = await page.evaluate(tick => window.drawCandidateFrame(tick), tick)
      writeFileSync(join(temp, String(tick).padStart(3, '0') + '.png'), Buffer.from(png, 'base64'))
      if (tick % 30 === 0) console.log(`Rendered ${tick + 1}/${count}`)
    }
    mkdirSync(root, { recursive: true })
    execFileSync(process.env.VIDEO_PYTHON || 'python3', ['-c', `
import pathlib, sys
from PIL import Image
frames = [Image.open(path).convert('RGB') for path in sorted(pathlib.Path(sys.argv[1]).glob('*.png'))]
palette = frames[0].quantize(colors=256)
encoded = [frame.quantize(palette=palette, dither=Image.Dither.NONE) for frame in frames]
encoded[0].save(sys.argv[2], save_all=True, append_images=encoded[1:], duration=100, loop=0, disposal=2)
`, temp, join(root, 'patrol-preview.gif')], { stdio: 'inherit' })
  } finally {
    await browser.close()
    rmSync(temp, { recursive: true, force: true })
  }
}

main().catch(error => { console.error(error); process.exitCode = 1 })
