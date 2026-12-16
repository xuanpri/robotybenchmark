import { execFileSync } from 'node:child_process'
import { createHash } from 'node:crypto'
import { existsSync, mkdirSync, readdirSync, readFileSync, renameSync, writeFileSync } from 'node:fs'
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
if (!credentialPath || !outputPath) throw Error('Usage: guarded-bc-sol62.ts <host credential TOML> <output dir> [--scene-d|--scene-d-long-window|--scene-d-both-windows|--scene-e] [--terrain-map=<PNG>] [--repeats=<count>] [--start-run=<number>] [--retry-unavailable] [--only-ready] [--pause-after=<seconds>] [--recover-interrupted=<receipt list JSON>]')
const resuming = process.argv.includes('--retry-unavailable')
const crosswalk = process.argv.includes('--scene-e')
const longWindow = process.argv.includes('--scene-d-long-window')
const bothWindows = process.argv.includes('--scene-d-both-windows')
const simple = bothWindows || longWindow || process.argv.includes('--scene-d')
const mapFlag = '--terrain-map='
const mapPath = process.argv.find(arg => arg.startsWith(mapFlag))?.slice(mapFlag.length)
if (mapPath !== undefined && (!mapPath || !bothWindows || crosswalk)) throw Error('The static-map pilot requires --scene-d-both-windows and a PNG map')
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
const source = crosswalk ? 'results/scene-variants/crosswalk-hall-v1' :
  bothWindows ? 'results/scene-variants/guarded-d-both-windows-v1' :
  longWindow ? 'results/scene-variants/guarded-d-long-window-v1' :
  simple ? 'results/scene-variants/guarded-simple-d-v1' : 'results/scene-variants/guarded-candidates-v2'
type Scene = 'B' | 'C' | 'D' | 'E'
const scenes: Scene[] = crosswalk ? ['E'] : simple ? ['D'] : ['B', 'C']
type Condition = 'panoramic' | 'first-person'
const conditions: Condition[] = mapPath ? ['first-person'] : ['panoramic', 'first-person']
const phases = [0, .29, .63]
function positiveIntFlag(flag: string, fallback: number) {
  const value = process.argv.find(arg => arg.startsWith(flag + '='))?.slice(flag.length + 1)
  if (value === undefined) return fallback
  const number = Number(value)
  if (!/^\d+$/.test(value) || !Number.isSafeInteger(number) || number < 1) throw Error(`Invalid ${flag}: ${value}`)
  return number
}
const repeats = positiveIntFlag('--repeats', phases.length)
const startRun = positiveIntFlag('--start-run', 1)
if (!Number.isSafeInteger(startRun + repeats - 1)) throw Error('Run numbering exceeds the supported range')
const onlyReady = process.argv.includes('--only-ready')
// Check the wall clock before each new send so a process can stop at a receipt boundary.
const wallLimit = process.argv.some(arg => arg.startsWith('--pause-after=')) ? positiveIntFlag('--pause-after', 120) * 1000 : Infinity
const stopSendingAt = performance.now() + wallLimit
const recoveryPrefix = '--recover-interrupted='
const recoveryPath = process.argv.find(arg => arg.startsWith(recoveryPrefix))?.slice(recoveryPrefix.length)
const seed = 1
const legal = settings({ durations: [.2, .5, 1] })
const baseInstructions = `Control the player in a 3D stealth game. Reach the marked green exit. Avoid touching the patrol robots or entering their red vision regions. Use the current image and your own action history to decide. Directions are fixed to the world. A first-person camera starts facing east and faces the most recent movement direction; waiting keeps its heading. Movement speed is 2.5 m/s. Simulation time advances only while executing your action, including WAIT. Return a single JSON object with action (MOVE_NORTH, MOVE_SOUTH, MOVE_WEST, MOVE_EAST, or WAIT), duration (0.2, 0.5, or 1 second), and a short reason.`
const instructions = baseInstructions + (mapPath ? ' Image 1 is your current first-person view. Image 2 is a static overhead terrain map with cardinal directions, walls, entrance, and exit. The map contains no current player position, robot information, or patrol routes.' : '')

type Trial = { scene: typeof scenes[number]; condition: typeof conditions[number]; run: number; phaseOffset: number; patrolPhases?: number[] }
type Decoded = { responseId: string; model: string; message: string; usage?: { input_tokens: number; output_tokens: number } }
type Receipt = { request: unknown; imageSha256: string; state: 'in_flight' | 'finished'; startedAt: string;
  status?: number; contentType?: string; body?: string; error?: string; response?: Decoded; latency?: number;
  rateLimits?: { status: number; body: string }[];
  unavailable?: Pick<Receipt, 'startedAt' | 'status' | 'contentType' | 'body' | 'error' | 'latency' | 'rateLimits'>[];
  interrupted?: { startedAt: string; rateLimits?: { status: number; body: string }[] }[] }

function read<T>(path: string): T { return JSON.parse(readFileSync(path, 'utf8')) }
const recoveries = new Map((recoveryPath ? read<{ path: string; startedAt: string }[]>(recoveryPath) : [])
  .map(({ path, startedAt }) => [resolve(path), startedAt]))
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
    // Match the exact aged request, so an interrupted recovery cannot be sent twice by the same allowance.
    const recover = prior.state === 'in_flight' && recoveries.get(resolve(path)) === prior.startedAt &&
      Date.now() - Date.parse(prior.startedAt) >= 150_000
    const pausedAfterRateLimit = prior.state === 'finished' && prior.status === 429 && prior.error === 'paused_for_wall_clock'
    if (!recover && !pausedAfterRateLimit && (!resuming || !rejectedByGateway(prior))) return prior
    if (performance.now() >= stopSendingAt) throw Error('paused_for_wall_clock')
    const { startedAt, status, contentType, body, error, latency, rateLimits } = prior
    receipt.unavailable = prior.unavailable
    receipt.interrupted = prior.interrupted
    if (recover) receipt.interrupted = [...(prior.interrupted ?? []), { startedAt, rateLimits }]
    else receipt.unavailable = [...(prior.unavailable ?? []), { startedAt, status, contentType, body, error, latency,
      rateLimits: pausedAfterRateLimit ? rateLimits?.slice(0, -1) : rateLimits }]
    save(path, receipt)
  } else {
    if (performance.now() >= stopSendingAt) throw Error('paused_for_wall_clock')
    writeFileSync(path, JSON.stringify(receipt), { flag: 'wx', mode: 0o600 })
  }
  const start = performance.now()
  try {
    for (let retry = 0; ; retry++) {
      if (retry > 0 && performance.now() >= stopSendingAt) throw Error('paused_for_wall_clock')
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
const pairedPhases = longWindow || bothWindows
  ? read<{ phaseOffset: number; patrolPhases: number[] }[]>(join(source, 'D', 'paired-phases.json')) : undefined
const trials: Trial[] = Array.from({ length: repeats }, (_, index) => startRun + index).flatMap(run => {
  const phaseIndex = (run - 1) % phases.length
  return scenes.flatMap(scene => conditions.map(condition => ({ scene, condition, run, phaseOffset: phases[phaseIndex],
    ...(pairedPhases && { patrolPhases: pairedPhases[phaseIndex].patrolPhases }) })))
})
const runtime = createRequire(import.meta.url)('puppeteer-core')
const bundle = await build({ entryPoints: ['src/video/capture.ts'], bundle: true, globalName: 'ArenaFilm', write: false })
const captureJs = bundle.outputFiles[0].text
const terrainMap = mapPath ? readFileSync(mapPath) : undefined
if (terrainMap && !terrainMap.subarray(0, 8).equals(Buffer.from('89504e470d0a1a0a', 'hex'))) throw Error('Invalid terrain-map PNG')
const mapRecord = terrainMap && { file: 'terrain-map.png', sha256: createHash('sha256').update(terrainMap).digest('hex'),
  imageSize: [terrainMap.readUInt32BE(16), terrainMap.readUInt32BE(20)] }
const mapDataUri = terrainMap && 'data:image/png;base64,' + terrainMap.toString('base64')
const manifest = { base, model, source, seed, trials, actionDurations: legal.durations, crossRunMemory: false,
  configs, instructions, input: terrainMap ? 'current first-person screenshot, static terrain map, and own action history' :
    'one current screenshot plus own action history', imageSize: [1280, 720],
  captureSha256: createHash('sha256').update(captureJs).digest('hex'), ...(mapRecord && { terrainMap: mapRecord }) }
mkdirSync(root, { recursive: true })
const manifestPath = join(root, 'manifest.json')
if (existsSync(manifestPath) && JSON.stringify(read(manifestPath)) !== JSON.stringify(manifest)) throw Error('manifest_mismatch')
if (terrainMap && mapRecord) {
  const archivedMap = join(root, mapRecord.file)
  if (existsSync(archivedMap)) {
    if (!readFileSync(archivedMap).equals(terrainMap)) throw Error('terrain_map_mismatch')
  } else writeFileSync(archivedMap, terrainMap, { flag: 'wx' })
}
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
    if (prior.outcome !== 'incomplete' || !(isRetryable(prior.error) || prior.error === 'paused_for_wall_clock' ||
      (prior.error === 'unknown_inflight' && recoveries.size))) return prior
    probeAt = prior.actions + 1
  }
  mkdirSync(join(dir, 'wire'), { recursive: true })
  const baseline: Config = configs[trial.scene]
  const config = { ...baseline, patrols: baseline.patrols.map((patrol, index) => ({ ...patrol,
    phase: trial.patrolPhases?.[index] ?? (patrol.phase + trial.phaseOffset) % 1 })) }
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
      const request = (image_url: string, mapUrl?: string) => ({ model, store: false, instructions, input: [{ role: 'user', content: [
        { type: 'input_text', text }, { type: 'input_image', image_url, detail: 'auto' },
        ...(mapUrl ? [{ type: 'input_image', image_url: mapUrl, detail: 'auto' }] : []),
      ] }] })
      const receipt = await send(join(dir, 'wire', `act-${String(index).padStart(3, '0')}.json`),
        request('../' + imageName, mapRecord && '../../' + mapRecord.file),
        request('data:image/png;base64,' + png.toString('base64'), mapDataUri), createHash('sha256').update(png).digest('hex'))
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
      (receipt.interrupted ?? []).reduce((count, item) => count + 1 + (item.rateLimits?.length ?? 0), 0) +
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
  const pending = onlyReady ? trials.filter(trial => {
    const dir = join(root, outputName(trial), 'wire')
    return !existsSync(dir) || !readdirSync(dir).some(file => file.endsWith('.json') && read<Receipt>(join(dir, file)).state === 'in_flight')
  }) : [...trials]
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
      if (performance.now() >= stopSendingAt) break
      await run(trial)
      updateSummary()
    }
  })
  await Promise.all(workers)
} finally { await browser.close() }
