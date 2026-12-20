import { execFileSync } from 'node:child_process'
import { createHash } from 'node:crypto'
import { existsSync, mkdirSync, readFileSync, renameSync, writeFileSync } from 'node:fs'
import { createRequire } from 'node:module'
import { join, resolve } from 'node:path'
import { setTimeout as sleep } from 'node:timers/promises'
import { build } from 'esbuild'
import { LearningWorld, parseChoice, settings, type PublicTurn } from '../src/learning/protocol'
import type { AttemptFilm, Replay } from '../src/video/replay'

const base = 'https://home.conc.tech:9999'
const model = process.env.SCENE_BATCH_MODEL ?? 'gpt-6.2-sol'
if (!['gpt-6.2-sol', 'gpt-6.3-astra'].includes(model)) throw Error('Invalid SCENE_BATCH_MODEL')
const scenes = (process.env.SCENE_BATCH_SCENES ?? '1,2,3').split(',').map(Number)
if (new Set(scenes).size !== scenes.length || scenes.some(scene => ![1, 2, 3, 4].includes(scene))) throw Error('Invalid SCENE_BATCH_SCENES')
const runs = Number(process.env.SCENE_BATCH_RUNS ?? 8)
if (!Number.isInteger(runs) || runs < 1 || runs > 8) throw Error('Invalid SCENE_BATCH_RUNS')
const stream = process.env.SCENE_BATCH_STREAM === '1'
const queuePauseFile = process.env.SCENE_BATCH_QUEUE_PAUSE_FILE
const queuePaused = () => !!queuePauseFile && existsSync(queuePauseFile)
const validateOne = process.env.TECH9999_QUEUE_VALIDATE_ONE === '1'
const referenceModel = 'gpt-5.6-sol'
const views = ['image-overhead', 'image-first-person'] as const
const [credentialFile, outputDir, flag] = process.argv.slice(2)
if (!credentialFile || !outputDir || (flag && !['--preflight', '--resume'].includes(flag))) {
  throw Error('Usage: scene-123-sol62.ts <gateway credential TOML> <output dir> [--preflight|--resume]')
}
const root = resolve(outputDir)
const preflight = flag === '--preflight'
const workers = Number(process.env.SCENE_BATCH_CONCURRENCY ?? 10)
if (!Number.isSafeInteger(workers) || workers < 1 || workers > 16) throw Error('Invalid SCENE_BATCH_CONCURRENCY')
const gatewayWorkers = Number(process.env.SCENE_BATCH_GATEWAY_CONCURRENCY ?? 3)
if (!Number.isSafeInteger(gatewayWorkers) || gatewayWorkers < 1 || gatewayWorkers > workers) throw Error('Invalid SCENE_BATCH_GATEWAY_CONCURRENCY')
const gatewayFailureLimit = Number(process.env.SCENE_BATCH_GATEWAY_FAILURE_LIMIT ?? 9)
if (!Number.isSafeInteger(gatewayFailureLimit) || gatewayFailureLimit < 1) throw Error('Invalid SCENE_BATCH_GATEWAY_FAILURE_LIMIT')
const requestTimeout = Number(process.env.SCENE_BATCH_TIMEOUT_MS ?? 150_000)
if (!Number.isSafeInteger(requestTimeout) || requestTimeout < 1_000 || requestTimeout > 300_000) throw Error('Invalid SCENE_BATCH_TIMEOUT_MS')
const gatewayRecoveredAt = process.env.SCENE_BATCH_GATEWAY_RECOVERED_AT
const recoveryTime = gatewayRecoveredAt === undefined ? undefined : Date.parse(gatewayRecoveredAt)
if (recoveryTime !== undefined && !Number.isFinite(recoveryTime)) throw Error('Invalid SCENE_BATCH_GATEWAY_RECOVERED_AT')

type Trial = { scene: number; view: typeof views[number]; run: number }
type Payload = {
  objective: string; remaining: { actions: number | 'unlimited'; simulation_time: number }
  legal_actions: string[]; durations: number[]
  action_history: { action: string; duration: number; reason?: string; feedback: string }[]
}
type SourceRequest = { model: string; messages: [
  { role: 'system'; content: string },
  { role: 'user'; content: [{ type: 'text'; text: string }, { type: 'image_url'; image_url: { url: string } }] },
] }
type ResponsePart = { type: string; text?: string }
type ResponseEnvelope = {
  id?: string; model?: string; status?: string; error?: { code?: string }; usage?: { input_tokens: number; output_tokens: number }
  output?: { type: string; role?: string; content?: ResponsePart[] }[]
}
type Answer = { id: string; model: string; text: string; usage?: ResponseEnvelope['usage'] }
type Receipt = {
  request: unknown; imageSha256: string; startedAt: string; finishedAt?: string; status?: number;
  contentType?: string; body?: string; latency?: number; answer?: Answer; error?: string; retryAfter?: string
}
type Result = Trial & { reference: string; outcome: string; simulationSeconds: number; actions: number;
  gatewayRequests: number; completedResponses: number; inputTokens: number; outputTokens: number; error?: string }

function read<T>(path: string): T { return JSON.parse(readFileSync(path, 'utf8')) }
function save(path: string, value: unknown) {
  writeFileSync(path + '.tmp', JSON.stringify(value, null, 2) + '\n', { mode: 0o600 })
  renameSync(path + '.tmp', path)
}
const sha256 = (input: Buffer | string) => createHash('sha256').update(input).digest('hex')
const runLabel = (run: number) => String(run).padStart(3, '0')
const trialName = ({ scene, view, run }: Trial) => `scene-${scene}-${view}-run-${runLabel(run)}`
const dataURI = (image: Buffer) => 'data:image/png;base64,' + image.toString('base64')

const cases = Array.from({ length: runs }, (_, index) => 1 + index).flatMap(run =>
  scenes.flatMap(scene => views.map(view => {
    const trial = { scene, view, run }
    const legacy = scene === 1 && run <= 3
    const archive = legacy
      ? join('results', `hybrid-A-N1-${view === 'image-overhead' ? 'image' : 'first-person'}-only-run-${runLabel(run)}`)
      : join('results/scene-variants', trialName(trial))
    const replay = read<Replay>(join(archive, 'replay.json'))
    const original = replay.attempts[0]
    const wire = read<{ body: SourceRequest }>(join(archive, 'wire', legacy ? '1-act-1-0.json' : 'act-1-0.json')).body
    const [text, image] = wire.messages[1].content
    const opening = readFileSync(join(archive, 'decision-1.png'))
    const payload = JSON.parse(text.text) as Payload
    const world = new LearningWorld()
    world.reset(original.seed, original.config)
    if (wire.model !== referenceModel || image.image_url.url !== dataURI(opening) ||
      JSON.stringify(world.sample()) !== JSON.stringify(original.frames[0]) || payload.action_history.length !== 0 ||
      payload.remaining.simulation_time !== original.config.maxTime || typeof payload.remaining.actions !== 'number') {
      throw Error(`Historical baseline mismatch in ${archive}`)
    }
    return { trial, archive, opening, payload, instructions: wire.messages[0].content,
      config: original.config, seed: original.seed, initial: original.frames[0], actionCap: legacy ? payload.remaining.actions : undefined,
      baseline: { outcome: original.result, simulationSeconds: original.frames.at(-1)!.full.time, actions: original.decisions.length } }
  })))
type TrialCase = typeof cases[number]

const require = createRequire(import.meta.url)
type Page = {
  setViewport(viewport: { width: number; height: number; deviceScaleFactor: number }): Promise<void>
  addScriptTag(script: { content: string }): Promise<unknown>
  evaluate(script: string): Promise<string>
  close(): Promise<void>
}
type Browser = { newPage(): Promise<Page>; close(): Promise<void> }
const puppeteer = require('puppeteer-core') as { launch(options: object): Promise<Browser> }
const bundle = (await build({ entryPoints: ['src/video/capture.ts'], bundle: true, globalName: 'ArenaFilm', write: false })).outputFiles[0].text
const manifest = { base, model, referenceModel, crossRunMemory: false, ...(stream && { stream }), captureSha256: sha256(bundle),
  capture: { size: [1280, 720], visionRange: 5, visionDegrees: 90 },
  trials: cases.map(c => ({ ...c.trial, seed: c.seed, reference: c.archive, startImageSha256: sha256(c.opening),
    instructionsSha256: sha256(c.instructions), configSha256: sha256(JSON.stringify(c.config)),
    actionCap: c.actionCap ?? null, baseline: c.baseline })) }
mkdirSync(root, { recursive: true })
const manifestPath = join(root, 'manifest.json')
if (existsSync(manifestPath) && JSON.stringify(read(manifestPath)) !== JSON.stringify(manifest)) throw Error('manifest_mismatch')
save(manifestPath, manifest)

const preflightPath = join(root, 'preflight.json')
if (!preflight && !existsSync(preflightPath)) throw Error('Run --preflight before calling the API')
const key = preflight ? undefined : gatewayKey()
const chromium = require('@sparticuz/chromium')
console.log('Starting Chromium for', cases.length, 'trials')
const launchWatchdog = setTimeout(() => {
  // Puppeteer also cleans up its browser process on driver exit, even if CDP is stuck.
  console.error('Chromium did not finish initializing within 45 seconds')
  process.exit(queuePauseFile && !preflight ? 75 : 1)
}, 45_000)
let browser: Browser
try {
  browser = await puppeteer.launch({ executablePath: process.env.CHROME_BIN ?? await chromium.executablePath(),
    headless: true, pipe: true,
    args: [...chromium.args, '--no-sandbox', '--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'],
    handleSIGINT: false, handleSIGTERM: false, protocolTimeout: 120_000 })
} catch (error) {
  if (queuePauseFile && !preflight && error instanceof Error && error.name === 'TimeoutError') {
    console.error('Chromium startup timed out:', error.message)
    process.exit(75)
  }
  throw error
} finally {
  clearTimeout(launchWatchdog)
}
console.log('Chromium ready')
async function setupCapture(page: Page, entry: TrialCase) {
  await page.setViewport({ width: 1280, height: 720, deviceScaleFactor: 1 })
  await page.addScriptTag({ content: bundle })
  const options = { cones: true, omniscient: true, firstPerson: entry.trial.view === 'image-first-person' }
  await page.evaluate(`window.captureDecision = ArenaFilm.setupDecisionScreenshot(${JSON.stringify(entry.config.room)}, ${JSON.stringify(options)})`)
}
async function screenshot(page: Page, frame: TrialCase['initial']['full']) {
  const url: string = await page.evaluate(`window.captureDecision(${JSON.stringify(frame)})`)
  const png = Buffer.from(url.split(',')[1], 'base64')
  if (png.readUInt32BE(16) !== 1280 || png.readUInt32BE(20) !== 720 || png.length < 10_000) throw Error('invalid_capture')
  return png
}

function currentPayload(entry: TrialCase, turns: PublicTurn[], time: number): Payload {
  const actionsLeft = entry.payload.remaining.actions as number
  return { ...entry.payload, remaining: { actions: turns.length < actionsLeft ? actionsLeft - turns.length : 'unlimited',
    simulation_time: entry.config.maxTime - time },
  action_history: turns.map(({ choice, feedback }) => ({ action: choice!.action, duration: choice!.duration, reason: choice!.reason, feedback })) }
}

function decode(body: string, contentType: string): Answer {
  let response: ResponseEnvelope | undefined
  if (contentType.includes('text/event-stream') || /^\s*(event:|data:|:)/.test(body)) {
    for (const record of body.split(/\r?\n\r?\n/)) {
      const data = record.split(/\r?\n/).filter(line => line.startsWith('data:')).map(line => line.slice(5).trim()).join('\n')
      if (!data || data === '[DONE]') continue
      const event = JSON.parse(data) as { type: string; code?: string; error?: { code?: string; type?: string }; response?: ResponseEnvelope }
      if (event.type === 'response.completed') response = event.response
      if (['error', 'response.failed', 'response.incomplete'].includes(event.type)) {
        throw Error(event.code ?? event.response?.error?.code ?? event.error?.code ?? event.error?.type ?? event.type)
      }
    }
  } else response = JSON.parse(body) as ResponseEnvelope
  if (response?.status !== 'completed' || !response.id || !response.model) throw Error('response_not_completed')
  if (response.model !== model && !(response.model.startsWith(model + '-') && /^\d{4}-\d{2}-\d{2}$/.test(response.model.slice(model.length + 1)))) {
    throw Error('response_model_mismatch')
  }
  const message = (response.output ?? []).flatMap(item => item.type === 'message' && item.role === 'assistant' ? item.content ?? [] : [])
  return { id: response.id, model: response.model, usage: response.usage,
    text: message.filter(part => part.type === 'output_text').map(part => part.text ?? '').join('') }
}

function isQuotaError(message: string): boolean {
  return /credit_balance_exhausted|insufficient.quota|insufficient.balance|余额不足|额度不足/i.test(message)
}

function isBalanceReceipt(receipt?: Receipt): boolean {
  return receipt?.error === 'auth_or_balance' || (receipt?.status === 200 && receipt.error === 'error' &&
    isQuotaError(receipt.body ?? ''))
}

function gatewayKey() {
  return execFileSync('python3', ['-c', `
import sys, tomllib
from urllib.parse import urlsplit
with open(sys.argv[1], 'rb') as source:
    provider = tomllib.load(source)['model_providers']['OpenAI']
url, target = urlsplit(provider['base_url']), urlsplit(sys.argv[2])
assert (url.scheme, url.netloc) == (target.scheme, target.netloc)
assert provider['wire_api'] == 'responses'
key = provider['experimental_bearer_token'].strip()
assert key and not any(c.isspace() for c in key)
sys.stdout.write(key)
`, credentialFile, base], { encoding: 'utf8', stdio: ['ignore', 'pipe', 'pipe'] })
}

async function runBatch(key: string) {
  const queue = [...cases].sort((a, b) => a.baseline.actions - b.baseline.actions || a.trial.run - b.trial.run || b.trial.scene - a.trial.scene)
  if (validateOne) {
    const first = queue.find(entry => {
      const result = join(root, trialName(entry.trial), 'result.json')
      return !existsSync(result) || read<Result>(result).outcome === 'incomplete'
    })
    queue.splice(0, queue.length, ...(first ? [first] : []))
  }
  let dispatchStopped = false
  let next = 0
  let inflight = 0, concurrency = gatewayWorkers, cooldown = 0
  let upstreamFailures = 0, singleRequestRateLimits = 0
  const waiting: (() => void)[] = []

  async function schedule() {
    for (;;) {
      if (queuePaused()) stop()
      if (dispatchStopped) return false
      if (Date.now() < cooldown) await sleep(cooldown - Date.now())
      else if (inflight >= concurrency) await new Promise<void>(resolve => waiting.push(resolve))
      else { inflight++; return true }
    }
  }

  function stop() { dispatchStopped = true; waiting.splice(0).forEach(wake => wake()) }
  process.once('SIGINT', stop)
  process.once('SIGTERM', stop)

  async function send(dir: string, step: number, entry: TrialCase, payload: Payload, image: Buffer): Promise<Receipt[]> {
    const imageName = `decision-${step}.png`
    const request = (image_url: string) => ({ model, instructions: entry.instructions, store: false, ...(stream && { stream }), input: [{ role: 'user', content: [
      { type: 'input_text', text: JSON.stringify(payload) }, { type: 'input_image', image_url, detail: 'auto' },
    ] }] })
    const archived = request('../' + imageName)
    const imageSha256 = sha256(image)
    const receipts: Receipt[] = []
    let sessionSends = 0
    for (let number = 1; ; number++) {
      const path = join(dir, 'wire', `act-${String(step).padStart(3, '0')}-${number}.json`)
      if (existsSync(path)) {
        const prior = read<Receipt>(path)
        if (JSON.stringify(prior.request) !== JSON.stringify(archived) || prior.imageSha256 !== imageSha256) throw Error('receipt_mismatch')
        receipts.push(prior)
        if (prior.answer || !prior.finishedAt) return receipts
        continue
      }
      const previous = receipts.at(-1)
      const retryable = previous && [429, 502, 503, 504].includes(previous.status ?? 0)
      const afterRecharge = flag === '--resume' && isBalanceReceipt(previous) && sessionSends === 0
      const timedOut = (item?: Receipt) => item?.finishedAt && item.status === undefined && /aborted due to timeout/i.test(item.error ?? '')
      const timeouts = receipts.filter(timedOut)
      const beforeRecovery = recoveryTime !== undefined && timeouts.every(item => Date.parse(item.finishedAt!) < recoveryTime)
      const afterTimeout = flag === '--resume' && timedOut(previous) && (timeouts.length === 1 || beforeRecovery || queuePauseFile) && sessionSends === 0
      const afterConnectionError = queuePauseFile && previous?.status === undefined && previous?.error === 'fetch failed' && sessionSends === 0
      if (dispatchStopped || sessionSends >= 4 || (previous && !retryable && !afterRecharge && !afterTimeout && !afterConnectionError)) return receipts
      if (sessionSends > 0) await sleep(2000 * sessionSends)
      if (!await schedule()) return receipts
      const receipt: Receipt = { request: archived, imageSha256, startedAt: new Date().toISOString() }
      const start = performance.now()
      try {
        writeFileSync(path, JSON.stringify(receipt), { flag: 'wx', mode: 0o600, flush: true })
        receipts.push(receipt)
        sessionSends++
        const reply = await fetch(base + '/v1/responses', { method: 'POST', redirect: 'error', signal: AbortSignal.timeout(requestTimeout),
          headers: { 'Content-Type': 'application/json', Authorization: 'Bearer ' + key },
          body: JSON.stringify(request(dataURI(image))) })
        receipt.status = reply.status
        receipt.contentType = reply.headers.get('content-type') ?? ''
        receipt.retryAfter = reply.headers.get('retry-after') ?? undefined
        receipt.body = (await reply.text()).replaceAll(key, '[REDACTED]')
        if (!reply.ok) {
          if (reply.status === 429) {
            if (concurrency === 1 && inflight === 1) singleRequestRateLimits++
            if (Date.now() >= cooldown) {
              concurrency = Math.max(1, concurrency - 1)
              const seconds = Number(receipt.retryAfter) || 12
              cooldown = Date.now() + Math.min(90, Math.max(5, seconds)) * 1000
              console.log('Gateway 429. Active request limit:', concurrency)
            }
          }
          if ([401, 402, 403].includes(reply.status) || isQuotaError(receipt.body)) {
            stop()
            throw Error('auth_or_balance')
          }
          throw Error('http_' + reply.status)
        }
        receipt.answer = decode(receipt.body, receipt.contentType)
        upstreamFailures = 0
        singleRequestRateLimits = 0
      } catch (failure) {
        if (!receipts.includes(receipt)) throw failure
        receipt.error = (failure as Error).message
        if (isQuotaError(receipt.error)) {
          receipt.error = 'auth_or_balance'
          stop()
        }
        if ([502, 503, 504].includes(receipt.status ?? 0) || /aborted due to timeout/i.test(receipt.error)) upstreamFailures++
        if (upstreamFailures >= gatewayFailureLimit || singleRequestRateLimits >= 6) {
          console.log('Pausing new requests after repeated gateway errors.', { upstreamFailures, singleRequestRateLimits })
          stop()
        }
      } finally {
        inflight--
        waiting.shift()?.()
      }
      receipt.latency = (performance.now() - start) / 1000
      receipt.finishedAt = new Date().toISOString()
      save(path, receipt)
      if (receipt.answer) return receipts
    }
  }

  async function run(entry: TrialCase) {
    const name = trialName(entry.trial)
    const dir = join(root, name)
    const resultFile = join(dir, 'result.json')
    if (existsSync(resultFile) && read<Result>(resultFile).outcome !== 'incomplete') return
    mkdirSync(join(dir, 'wire'), { recursive: true })
    const world = new LearningWorld()
    world.reset(entry.seed, entry.config)
    const film: AttemptFilm = { id: name, stage: name, attempt: 1, seed: entry.seed, config: entry.config,
      hp: 100, after: 100, result: 'active', frames: [world.sample()], decisions: [] }
    const turns: PublicTurn[] = [], receipts: Receipt[] = []
    const legal = settings({ durations: entry.payload.durations })
    let page: Page | undefined
    let error: string | undefined
    let formatError = false
    try {
      while (world.observe().outcome === 'active' && turns.length < (entry.actionCap ?? Infinity)) {
        const step = turns.length + 1
        const before = world.sample().full
        const file = join(dir, `decision-${step}.png`)
        if (!existsSync(file)) {
          if (dispatchStopped) break
          if (step === 1) writeFileSync(file, entry.opening, { flag: 'wx' })
          else {
            if (!page) {
              page = await browser.newPage()
              await setupCapture(page, entry)
            }
            writeFileSync(file, await screenshot(page, before), { flag: 'wx' })
          }
        }
        const wire = await send(dir, step, entry, currentPayload(entry, turns, before.time), readFileSync(file))
        receipts.push(...wire)
        const last = wire.at(-1)
        if (!last?.answer) { error = last?.error ?? (last ? 'unknown_inflight' : 'dispatch_paused'); break }
        let choice
        try { choice = parseChoice(last.answer.text, legal) }
        catch { formatError = true; error = 'invalid_action'; break }
        const after = world.step(choice, () => film.frames.push(world.sample()))
        turns.push({ before, choice, after: world.sample().full, feedback: after.outcome })
        film.decisions.push({ ...choice, start: before.time, end: after.time, latency: last.latency ?? 0 })
      }
    } catch (failure) { error = (failure as Error).message }
    finally { if (page) await page.close().catch(() => {}) }
    const end = world.observe()
    film.result = formatError ? 'format_error' : error || dispatchStopped && end.outcome === 'active' ? 'incomplete'
      : end.outcome === 'active' ? 'action_budget' : end.outcome
    film.after = film.result === 'escaped' ? 100 : 90
    const result: Result = { ...entry.trial, reference: entry.archive, outcome: film.result, simulationSeconds: end.time,
      actions: turns.length, gatewayRequests: receipts.length, completedResponses: receipts.filter(r => r.answer).length,
      inputTokens: receipts.reduce((total, receipt) => total + (receipt.answer?.usage?.input_tokens ?? 0), 0),
      outputTokens: receipts.reduce((total, receipt) => total + (receipt.answer?.usage?.output_tokens ?? 0), 0), error }
    save(join(dir, 'replay.json'), { version: 1, agent: model, maxHP: 100, attempts: [film] } satisfies Replay)
    save(join(dir, 'turns.json'), turns)
    save(resultFile, result)
    console.log(name, result.outcome, result.actions, result.simulationSeconds, error ?? '')
  }

  await Promise.all(Array.from({ length: workers }, async () => {
    while (!dispatchStopped && !queuePaused() && next < queue.length) await run(queue[next++])
  }))
  const results = cases.flatMap(entry => {
    const path = join(root, trialName(entry.trial), 'result.json')
    return existsSync(path) ? [read<Result>(path)] : []
  })
  save(join(root, 'summary.json'), results)
  const incomplete = results.filter(r => r.outcome === 'incomplete')
  const completed = results.length - incomplete.length
  console.log('Completed', completed, '/', cases.length)
  if (validateOne && queue.length) {
    const trial = trialName(queue[0].trial)
    if (results.some(row => trialName(row) === trial && row.outcome !== 'incomplete')) {
      console.log('Validated', trial)
      process.exitCode = 76
      return
    }
  }
  if (queuePauseFile && completed !== cases.length) {
    const transient = /^(?:dispatch_paused|auth_or_balance|http_(?:429|502|503|504)|The operation was aborted due to timeout|fetch failed)$/
    process.exitCode = incomplete.every(r => !r.error || transient.test(r.error)) ? 75 : 1
  }
}

let finished = false
try {
  if (key === undefined) {
    const rows = []
    const samples = cases.filter(c => c.trial.run === Math.min(4, runs))
    for (const entry of samples) {
      const page = await browser.newPage()
      try {
        await setupCapture(page, entry)
        const opening = await screenshot(page, entry.initial.full)
        if (!opening.equals(entry.opening)) throw Error(`opening_render_mismatch: ${trialName(entry.trial)}`)
        const replay = read<Replay>(join(entry.archive, 'replay.json')).attempts[0]
        const frames = [replay.decisions[0]?.end, replay.decisions[1]?.end]
        for (const [index, time] of frames.entries()) {
          const file = join(entry.archive, `decision-${index + 2}.png`)
          if (!existsSync(file)) continue
          const frame = replay.frames.find(sample => sample.full.time === time)?.full
          if (!frame || !(await screenshot(page, frame)).equals(readFileSync(file))) throw Error(`render_mismatch: ${file}`)
          rows.push(file)
        }
      } finally { await page.close() }
    }
    save(preflightPath, { historicalTrials: cases.length, openingRendersMatched: samples.length, subsequentFramesMatched: rows })
    console.log('Preflight passed for', cases.length, 'historical trials')
  } else {
    await runBatch(key)
  }
  finished = true
} finally {
  const closeWatchdog = setTimeout(() => {
    console.error('Chromium did not shut down within 15 seconds')
    process.exit(finished ? process.exitCode ?? 0 : 1)
  }, 15_000)
  try { await browser.close() }
  finally { clearTimeout(closeWatchdog) }
}
