import { execFileSync } from 'node:child_process'
import { mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs'
import { createRequire } from 'node:module'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { build } from 'esbuild'
import type { Config } from '../src/sim/config'
import type { Frame } from '../src/sim/session'
import { DT, Physics } from '../src/sim/world'
import type { Replay } from '../src/video/replay'

const root = 'results/scene-variants'
const output = process.argv[2] ?? join(root, 'scene-1-2-4-patrols')
const duration = 18
const fps = 10
const width = 960
const height = 540
const inputs = [
  { id: 1, file: 'scene-1-image-overhead-run-004/input-config.json' },
  { id: 2, file: 'scene-2/replay.json' },
  { id: 4, file: 'scene-4/replay.json' },
]

function patrolReplay(id: number, config: Config, seed: number): Replay {
  const physics = new Physics(config, seed)
  const frames = Array.from({ length: duration * fps + 1 }, (_, index) => {
    const time = index / fps
    const robots = physics.robots(Math.round(time / DT)).map(({ id, position, heading }) => ({ id, position, heading }))
    const frame: Frame = { time, player: config.room.spawn, heading: 0, outcome: 'active', robots }
    return { full: frame, limited: frame }
  })
  return { version: 1, agent: 'Scene survey', demo: true, attempts: [{
    id: `scene-${id}-patrol`, stage: `Scene ${id}`, attempt: 1, seed, config, hp: 100, after: 100,
    result: 'active', frames, decisions: [{ action: 'PATROL MOTION', start: 0, end: duration, latency: 0 }],
  }] }
}

const replays = inputs.map(({ id, file }) => {
  const archive = JSON.parse(readFileSync(join(root, file), 'utf8')) as Replay | { config: Config; seed: number }
  const { config, seed } = 'attempts' in archive ? archive.attempts[0] : archive
  if (config.robotCount !== 1) throw Error(`Expected one patrol in Scene ${id}`)
  return patrolReplay(id, config, seed)
})

const chrome = process.env.CHROME_BIN
if (!chrome) throw Error('Set CHROME_BIN to the Chromium executable')
const puppeteer = createRequire(import.meta.url)('puppeteer-core')
const bundle = await build({ entryPoints: ['src/video/capture.ts'], bundle: true, globalName: 'ArenaFilm', write: false })
const browser = await puppeteer.launch({ executablePath: chrome, headless: true,
  args: ['--no-sandbox', '--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'], protocolTimeout: 180_000 })
const temp = mkdtempSync(join(tmpdir(), 'scene-124-patrols-'))
type BrowserFilm = { count: number; canvas: HTMLCanvasElement; paint(frame: number): boolean }
type BrowserCapture = Window & { ArenaFilm: { setup(replay: Replay, index: number, layout: string, timing: string): BrowserFilm };
  patrolFrame(frame: number): string }
try {
  const page = await browser.newPage()
  await page.setViewport({ width: 1920, height: 1080, deviceScaleFactor: 1 })
  await page.addScriptTag({ content: bundle.outputFiles[0].text })
  const frames: number = await page.evaluate(({ replays, width, height }: { replays: Replay[]; width: number; height: number }) => {
    const browser = window as unknown as BrowserCapture
    const films = replays.map(replay => browser.ArenaFilm.setup(replay, 0, 'omniscient', 'simulation'))
    const plate = document.createElement('canvas')
    plate.width = width * films.length
    plate.height = height
    const context = plate.getContext('2d', { alpha: false })!
    browser.patrolFrame = frame => {
      for (const [index, film] of films.entries()) {
        film.paint(frame)
        context.drawImage(film.canvas, index * width, 0, width, height)
      }
      return plate.toDataURL('image/png').split(',')[1]
    }
    return Math.min(...films.map(film => film.count))
  }, { replays, width, height })
  if (frames !== duration * 30) throw Error(`Unexpected renderer frame count: ${frames}`)
  for (let tick = 0; tick < duration * fps; tick++) {
    const png: string = await page.evaluate(`window.patrolFrame(${tick * 30 / fps})`)
    writeFileSync(join(temp, `${String(tick).padStart(3, '0')}.png`), Buffer.from(png, 'base64'))
    if (tick % 30 === 0) console.log(`Rendered ${tick + 1}/${duration * fps}`)
  }
  mkdirSync(output, { recursive: true })
  execFileSync(process.env.VIDEO_PYTHON ?? 'python3', ['-c', `
import sys
from pathlib import Path
from PIL import Image

temp, out = map(Path, sys.argv[1:3])
width, height, fps = map(int, sys.argv[3:6])
ids = sys.argv[6:]
paths = sorted(temp.glob('*.png'))
outputs = ['scene-' + scene + '-patrol.gif' for scene in ids] + ['scene-1-2-4-patrols.gif']

def panels(sheet):
    for i in range(len(ids)):
        yield sheet.crop((i * width, 0, (i + 1) * width, height))
    yield sheet.resize((sheet.width // 2, sheet.height // 2), Image.Resampling.LANCZOS)

# Use a shared palette for every frame of each GIF, sampling the entire clip.
palettes = [Image.new('RGB', (320, 180)) for _ in outputs]
for i in range(16):
    with Image.open(paths[i * (len(paths) - 1) // 15]) as sheet:
        for palette, panel in zip(palettes, panels(sheet.convert('RGB'))):
            palette.paste(panel.resize((80, 45), Image.Resampling.LANCZOS), ((i % 4) * 80, (i // 4) * 45))
palettes = [palette.quantize(colors=256) for palette in palettes]
sequences = [[] for _ in outputs]
for path in paths:
    with Image.open(path) as sheet:
        for sequence, palette, panel in zip(sequences, palettes, panels(sheet.convert('RGB'))):
            sequence.append(panel.quantize(palette=palette, dither=Image.Dither.NONE))
for name, sequence in zip(outputs, sequences):
    sequence[0].save(out / name, save_all=True, append_images=sequence[1:], duration=1000 // fps, loop=0, disposal=1)
    print(f'{name}: {len(sequence)} frames, {sequence[0].size}')
`, temp, output, String(width), String(height), String(fps), ...inputs.map(({ id }) => String(id))], { stdio: 'inherit' })
  writeFileSync(join(output, 'manifest.json'), JSON.stringify({
    renderer: 'src/video/capture.ts (Scene survey, omniscient, simulation)', playerRendered: false,
    duration, fps, individualSize: [width, height], montageSize: [width * inputs.length / 2, height / 2],
    inputs: inputs.map(({ id, file }, i) => ({ id, archive: join(root, file), seed: replays[i].attempts[0].seed })),
  }, null, 2) + '\n')
} finally {
  await browser.close()
  rmSync(temp, { recursive: true, force: true })
}
