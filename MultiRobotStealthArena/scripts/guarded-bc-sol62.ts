import { execFileSync } from 'node:child_process'
import { createHash } from 'node:crypto'
import { existsSync, mkdirSync, readFileSync, renameSync, writeFileSync } from 'node:fs'
import { createRequire } from 'node:module'
import { join, resolve } from 'node:path'
import { setTimeout as sleep } from 'node:timers/promises'
import { build } from 'esbuild'
import { actions, type Config } from '../src/sim/config'
import type { Frame } from '../src/sim/session'
import { LearningWorld, parseChoice, settings, type PublicTurn } from '../src/learning/protocol'
import type { AttemptFilm, Replay } from '../src/video/replay'

const base = 'https://home.conc.tech:9999'
const model = 'gpt-6.2-sol'
const [credentialPath, outputPath] = process.argv.slice(2)
if (!credentialPath || !outputPath) throw Error('Usage: guarded-bc-sol62.ts <host credential TOML> <output dir>')
const resuming = process.argv.includes('--retry-unavailable')
const key = execFileSync('python3', ['-c', `
import sys, tomllib
from urllib.parse import urlsplit
with open(sys.argv[1], 'rb') as stream:
    provider = tomllib.load(stream)['model_providers']['OpenAI']
url = urlsplit(provider['base_url'])
assert (url.scheme, url.netloc) == ('https', urlsplit(sys.argv[2]).netloc)
assert provider['wire_api'] == 'responses'
token = provider['experimental_bearer_token'].strip()
assert token and '\\r' not in token and '\\n' not in token
sys.stdout.write(token)
`, credentialPath, base], { encoding: 'utf8', stdio: ['ignore', 'pipe', 'pipe'] })

const root = resolve(outputPath)
const source = 'results/scene-variants/guarded-candidates-v2'
const scenes = ['B', 'C'] as const
const conditions = ['panoramic', 'first-person'] as const
const phases = [0, .29, .63]
const seed = 1
const legal = settings({ durations: [.2, .5, 1] })
const instructions = `Control the player in a 3D stealth game. Reach the marked green exit. Avoid touching the patrol robots or entering their red vision regions. Use the current image and your own action history to decide. Directions are fixed to the world. A first-person camera starts facing east and faces the most recent movement direction; waiting keeps its heading. Movement speed is 2.5 m/s. Simulation time advances only while executing your action, including WAIT. Return a single JSON object with action (MOVE_NORTH, MOVE_SOUTH, MOVE_WEST, MOVE_EAST, or WAIT), duration (0.2, 0.5, or 1 second), and a short reason.`

type Trial = { scene: typeof scenes[number]; condition: typeof conditions[number]; run: number; phaseOffset: number }
type Decoded = { responseId: string; model: string; message: string; usage?: { input_tokens: number; output_tokens: number } }
type Receipt = { request: unknown; imageSha256: string; state: 'in_flight' | 'finished'; startedAt: string;
  status?: number; contentType?: string; body?: string; error?: string; response?: Decoded; latency?: number;
  rateLimits?: { status: number; body: string }[];
  unavailable?: Pick<Receipt, 'startedAt' | 'status' | 'contentType' | 'body' | 'error' | 'latency' | 'rateLimits'>[] }

function read<T>(path: string): T { return JSON.parse(readFileSync(path, 'utf8')) }
function save(path: string, value: unknown) {
  writeFileSync(path + '.tmp', JSON.stringify(value, null, 2) + '\n', { mode: 0o600 })
  renameSync(path + '.tmp', path)
}

function decode(body: string, contentType: string): Decoded {
  let response
  if (contentType.includes('text/event-stream') || /^\s*(event:|data:|:)/.test(body)) {
    for (const record of body.split(/\r?\n\r?\n/)) {
      const data = record.split(/\r?\n/).filter(line => line.startsWith('data:')).map(line => line.slice(5).trim()).join('\n')
      if (!data || data === '[DONE]') continue
      const event = JSON.parse(data)
      if (event.type === 'response.completed') response = event.response
      if (['error', 'response.failed', 'response.incomplete'].includes(event.type)) throw Error(event.code ?? event.response?.error?.code ?? event.type)
    }
  } else response = JSON.parse(body)
  if (response?.status !== 'completed' || !response.id) throw Error('response_not_completed')
  if (response.model !== model && !/^gpt-6\.2-sol-\d{4}-\d{2}-\d{2}$/.test(response.model)) throw Error('response_model_mismatch')
  const output = response.output.flatMap((item: { type: string; role: string; content: unknown[] }) =>
    item.type === 'message' && item.role === 'assistant' ? item.content : [])
  const message = output.filter((item: { type: string }) => item.type === 'output_text').map((item: { text: string }) => item.text).join('')
  return { responseId: response.id, model: response.model, message, usage: response.usage }
}

function rejectedByGateway(receipt: Receipt) {
  return receipt.state === 'finished' && !receipt.response && [502, 503].includes(receipt.status ?? 0) &&
    /temporarily unavailable/i.test(receipt.body ?? '')
}

async function send(path: string, archive: unknown, request: unknown, imageSha256: string) {
  const receipt: Receipt = { request: archive, imageSha256, state: 'in_flight', startedAt: new Date().toISOString() }
  if (existsSync(path)) {
    const prior = read<Receipt>(path)
    if (JSON.stringify(prior.request) !== JSON.stringify(archive) || prior.imageSha256 !== imageSha256) throw Error('receipt_mismatch')
    if (!resuming || !rejectedByGateway(prior)) return prior
    const { startedAt, status, contentType, body, error, latency, rateLimits } = prior
    receipt.unavailable = [...(prior.unavailable ?? []), { startedAt, status, contentType, body, error, latency, rateLimits }]
    save(path, receipt)
  } else {
    writeFileSync(path, JSON.stringify(receipt), { flag: 'wx', mode: 0o600 })
  }
  const start = performance.now()
  try {
    for (let retry = 0; ; retry++) {
      const reply = await fetch(base + '/v1/responses', {
        method: 'POST', redirect: 'error', signal: AbortSignal.timeout(150_000),
        headers: { 'Content-Type': 'application/json', Authorization: 'Bearer ' + key },
        body: JSON.stringify(request),
      })
      receipt.status = reply.status
      receipt.contentType = reply.headers.get('content-type') ?? ''
      receipt.body = (await reply.text()).replaceAll(key, '[REDACTED]')
      if (reply.status === 429 && retry < 2) {
        ;(receipt.rateLimits ??= []).push({ status: reply.status, body: receipt.body })
        save(path, receipt)
        const retryAfter = Number(reply.headers.get('retry-after'))
        await sleep(Math.min(30, Math.max(4 * (retry + 1), retryAfter || 0)) * 1000)
        continue
      }
      if (!reply.ok) throw Error('http_' + reply.status)
      receipt.response = decode(receipt.body, receipt.contentType)
      break
    }
  } catch (failure) {
    receipt.error = (failure as Error).message
  }
  receipt.latency = (performance.now() - start) / 1000
  receipt.state = 'finished'
  save(path, receipt)
  return receipt
}

const configs = Object.fromEntries(scenes.map(scene => [scene, read<Config>(join(source, scene, 'config.json'))]))
const trials = phases.flatMap((phaseOffset, index) => scenes.flatMap(scene => conditions.map(condition =>
  ({ scene, condition, run: index + 1, phaseOffset }))))
const runtime = createRequire(import.meta.url)('puppeteer-core')
const bundle = await build({ entryPoints: ['src/video/capture.ts'], bundle: true, globalName: 'ArenaFilm', write: false })
const captureJs = bundle.outputFiles[0].text
const manifest = { base, model, source, seed, trials, actionDurations: legal.durations, crossRunMemory: false,
  configs, instructions, input: 'one current screenshot plus own action history', imageSize: [1280, 720],
  captureSha256: createHash('sha256').update(captureJs).digest('hex') }
mkdirSync(root, { recursive: true })
const manifestPath = join(root, 'manifest.json')
if (existsSync(manifestPath) && JSON.stringify(read(manifestPath)) !== JSON.stringify(manifest)) throw Error('manifest_mismatch')
save(manifestPath, manifest)

const browser = await runtime.launch({ executablePath: process.env.CHROME_BIN, headless: true,
  args: ['--no-sandbox', '--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'], protocolTimeout: 180_000 })
const outputName = ({ scene, condition, run }: Trial) => `${scene}-${condition}-run-${run}`

function isRetryable(error?: string) { return resuming && ['http_502', 'http_503'].includes(error ?? '') }

async function run(trial: Trial, probe = false): Promise<Result> {
  const name = outputName(trial)
  const dir = join(root, name)
  const resultPath = join(dir, 'result.json')
  let probeAt = 1
  if (existsSync(resultPath)) {
    const prior = read<Result>(resultPath)
    if (prior.outcome !== 'incomplete' || !isRetryable(prior.error)) return prior
    probeAt = prior.actions + 1
  }
  mkdirSync(join(dir, 'wire'), { recursive: true })
  const baseline: Config = configs[trial.scene]
  const config = { ...baseline, patrols: baseline.patrols.map(patrol => ({ ...patrol, phase: (patrol.phase + trial.phaseOffset) % 1 })) }
  const world = new LearningWorld()
  world.reset(seed, config)
  const film: AttemptFilm = { id: name, stage: name, attempt: 1, seed, config,
    hp: 100, after: 100, result: 'active', frames: [world.sample()], decisions: [] }
  const turns: PublicTurn[] = []
  const receipts: Receipt[] = []
  const page = await browser.newPage()
  let error: string | undefined
  let formatError = false
  let probeOk = false
  console.log(name, 'started')
  try {
    await page.setViewport({ width: 1280, height: 720, deviceScaleFactor: 1 })
    await page.addScriptTag({ content: captureJs })
    const vision = { visionRange: config.visionRange, visionDegrees: config.visionDegrees }
    await page.evaluate(`window.captureDecision = ArenaFilm.setupDecisionScreenshot(${JSON.stringify(config.room)}, ${JSON.stringify({
      cones: true, omniscient: true, firstPerson: trial.condition === 'first-person', vision,
    })})`)
    while (world.observe().outcome === 'active') {
      const index = turns.length + 1
      const before = world.sample().full
      const imageName = `decision-${index}.png`
      const imagePath = join(dir, imageName)
      if (!existsSync(imagePath)) {
        const url: string = await page.evaluate(`window.captureDecision(${JSON.stringify(before satisfies Frame)})`)
        const png = Buffer.from(url.split(',')[1], 'base64')
        if (png.readUInt32BE(16) !== 1280 || png.readUInt32BE(20) !== 720 || png.length < 10_000) throw Error('invalid_capture')
        writeFileSync(imagePath, png, { flag: 'wx' })
      }
      const png = readFileSync(imagePath)
      const text = JSON.stringify({ objective: 'Reach the green exit safely.', seconds_remaining: Math.max(0, config.maxTime - before.time),
        action_history: turns.map(turn => [turn.choice!.action, turn.choice!.duration]) })
      const request = (image_url: string) => ({ model, store: false, instructions, input: [{ role: 'user', content: [
        { type: 'input_text', text }, { type: 'input_image', image_url, detail: 'auto' },
      ] }] })
      const receipt = await send(join(dir, 'wire', `act-${String(index).padStart(3, '0')}.json`), request('../' + imageName),
        request('data:image/png;base64,' + png.toString('base64')), createHash('sha256').update(png).digest('hex'))
      receipts.push(receipt)
      if (!receipt.response) { error = receipt.error ?? 'unknown_inflight'; break }
      if (probe && index === probeAt) { probeOk = true; break }
      let choice
      try { choice = parseChoice(receipt.response.message, legal) }
      catch { error = 'invalid_action'; formatError = true; break }
      const after = world.step(choice, () => film.frames.push(world.sample()))
      turns.push({ before, choice, after: world.sample().full, feedback: after.outcome })
      film.decisions.push({ ...choice, start: before.time, end: after.time, latency: receipt.latency ?? 0 })
      if (index % 10 === 0 || after.outcome !== 'active') console.log(name, index, after.time, after.outcome)
    }
  } catch (failure) {
    error = (failure as Error).message
  } finally { await page.close() }
  film.result = probeOk ? 'probe_ok' : error ? (formatError ? 'format_error' : 'incomplete') : world.observe().outcome
  film.after = film.result === 'escaped' ? 100 : 90
  const result = { ...trial, outcome: film.result, error, actions: turns.length, simulationSeconds: world.observe().time,
    gatewayRequests: receipts.reduce((total, receipt) => total + 1 + (receipt.rateLimits?.length ?? 0) +
      (receipt.unavailable ?? []).reduce((count, item) => count + 1 + (item.rateLimits?.length ?? 0), 0), 0),
    completedResponses: receipts.filter(receipt => receipt.response).length,
    inputTokens: receipts.reduce((total, receipt) => total + (receipt.response?.usage?.input_tokens ?? 0), 0),
    outputTokens: receipts.reduce((total, receipt) => total + (receipt.response?.usage?.output_tokens ?? 0), 0) }
  if (!probeOk) {
    save(join(dir, 'replay.json'), { version: 1, agent: model, maxHP: 100, attempts: [film] } satisfies Replay)
    save(join(dir, 'turns.json'), turns)
    save(resultPath, result)
  }
  console.log(name, JSON.stringify(result))
  return result
}

type Result = Trial & { outcome: string; error?: string; actions: number; simulationSeconds: number;
  gatewayRequests: number; completedResponses: number; inputTokens: number; outputTokens: number }
function updateSummary() {
  const rows = trials.flatMap(trial => {
    const path = join(root, outputName(trial), 'result.json')
    return existsSync(path) ? [read<Result>(path)] : []
  })
  save(join(root, 'summary.json'), rows.sort((a, b) => outputName(a).localeCompare(outputName(b))))
}

try {
  const pending = [...trials]
  if (resuming) {
    const probeTrial = pending.find(trial => {
      const path = join(root, outputName(trial), 'result.json')
      return existsSync(path) && isRetryable(read<Result>(path).error)
    })
    if (probeTrial) {
      const probe = await run(probeTrial, true)
      updateSummary()
      if (probe.outcome !== 'probe_ok') {
        console.log('Gateway probe did not return a model response. Remaining trials are preserved.')
        pending.length = 0
      }
    }
  }
  const workers = Array.from({ length: 4 }, async () => {
    for (let trial = pending.shift(); trial; trial = pending.shift()) {
      await run(trial)
      updateSummary()
    }
  })
  await Promise.all(workers)
} finally { await browser.close() }
