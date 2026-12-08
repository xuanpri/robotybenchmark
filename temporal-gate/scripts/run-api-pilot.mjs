import { strict as assert } from 'node:assert'
import { execFileSync } from 'node:child_process'
import { createHash, randomInt } from 'node:crypto'
import { mkdir, readFile, readdir, rename, writeFile } from 'node:fs/promises'
import { request } from 'node:https'
import { resolve } from 'node:path'
import { chromium } from 'playwright'
import { build } from 'vite'

const modelArg = process.argv.find(arg => arg.startsWith('--model='))?.slice('--model='.length)
const base = 'https://home.conc.tech:9999/v1'
const configPath = process.argv[2]
const outputPath = process.argv[3]
const worldArg = process.argv.find(arg => arg.startsWith('--world='))?.slice(8)
const resume = process.argv.includes('--resume')
const armArg = process.argv.find(arg => arg.startsWith('--replication-arm='))?.slice('--replication-arm='.length)
const offsetsArg = process.argv.find(arg => arg.startsWith('--phase-plan='))?.slice('--phase-plan='.length)
const retryDeniedTrial = process.argv.find(arg => arg.startsWith('--retry-denied-trial='))?.slice('--retry-denied-trial='.length)
if (retryDeniedTrial !== undefined && (!resume || !retryDeniedTrial)) {
  throw new Error('--retry-denied-trial requires --resume and one trial ID')
}
const scope = process.argv.find(arg => arg.startsWith('--only='))?.slice(7)?.split(',')
const panoramaFlag = '--unshielded-panorama-from='
const panoramaArg = process.argv.find(arg => arg.startsWith(panoramaFlag))?.slice(panoramaFlag.length)
const transientStatuses = [429, 502, 503, 504]
const retryDelaysMs = [8000, 20000, 45000]
const sleep = ms => new Promise(resolve => setTimeout(resolve, ms))
if (!configPath || !outputPath) throw new Error('Usage: node scripts/run-api-pilot.mjs <credential TOML path> <new results directory> [--world=world-a|world-b|world-c|world-m1|world-m2]')

const readCredential = `
import sys, tomllib
from urllib.parse import urlsplit
with open(sys.argv[1], 'rb') as file:
    provider = tomllib.load(file)['model_providers']['OpenAI']
url = urlsplit(provider.get('base_url', ''))
if (url.scheme,url.hostname,url.port) != ('https','home.conc.tech',9999):
    sys.exit('Credential host does not match experiment API host')
if provider.get('wire_api') != 'responses':
    sys.exit('Selected provider does not use Responses wire format')
secret = provider.get('experimental_bearer_token')
if not isinstance(secret,str) or not secret.strip() or any(c in secret for c in '\\r\\n'):
    sys.exit('Selected credential field is invalid')
sys.stdout.write(secret.strip())
`
const key = execFileSync('python3', ['-c', readCredential, configPath], {
  encoding: 'utf8', stdio: ['ignore', 'pipe', 'pipe'],
})
const root = resolve(outputPath)
const sha = value => createHash('sha256').update(value).digest('hex')

function getChunk(result) {
  const output = (Array.isArray(result) ? result[0] : result).output
  const chunk = output.find(file => file.type === 'chunk')
  if (!chunk) throw new Error('Could not build benchmark module')
  return chunk.code
}

async function json(path, data) {
  const tmp = path + '.partial'
  await writeFile(tmp, JSON.stringify(data, null, 2) + '\n', { mode: 0o600 })
  await rename(tmp, path)
}

async function readJson(path) {
  return JSON.parse(await readFile(path, 'utf8'))
}

function directRequest(payload) {
  const bytes = Buffer.from(payload)
  return new Promise((resolveRequest, reject) => {
    // Native HTTPS opens a TLS connection to the selected host without an HTTP proxy.
    const req = request(base + '/responses', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', 'Content-Length': bytes.length, Authorization: 'Bearer ' + key },
      signal: AbortSignal.timeout(240000),
    }, response => {
      const data = []
      response.on('data', chunk => data.push(chunk))
      response.on('end', () => resolveRequest({
        status: response.statusCode,
        type: response.headers['content-type'],
        retryAfter: response.headers['retry-after'] ?? null,
        body: Buffer.concat(data).toString('utf8').replaceAll(key, '[REDACTED]'),
      }))
      response.on('error', reject)
      response.on('aborted', () => reject(new Error('response_aborted')))
    })
    req.on('error', reject)
    req.end(bytes)
  })
}

function readResponse(wire) {
  if (wire.status !== 200) throw new Error('http_' + wire.status)
  let decoded
  const deltas = []
  if (wire.type?.includes('text/event-stream') || /^\s*(event:|data:)/.test(wire.body)) {
    for (const event of wire.body.split(/\r?\n\r?\n/)) {
      const data = event.split(/\r?\n/).filter(line => line.startsWith('data:')).map(line => line.slice(5).trim()).join('\n')
      if (!data || data === '[DONE]') continue
      const item = JSON.parse(data)
      if (item.type === 'response.output_text.delta') deltas.push(item.delta)
      if (item.type === 'response.completed') decoded = item.response
      if (['error', 'response.failed', 'response.incomplete'].includes(item.type)) {
        throw new Error(item.type + ':' + (item.code ?? item.response?.error?.code ?? 'provider'))
      }
    }
  } else {
    decoded = JSON.parse(wire.body)
  }
  if (!decoded || decoded.status !== 'completed' || !decoded.id) throw new Error('response_not_completed')
  const datedModel = typeof decoded.model === 'string' && decoded.model.startsWith(model + '-') &&
    /^\d{4}-\d{2}-\d{2}$/.test(decoded.model.slice(model.length + 1))
  if (decoded.model !== model && !datedModel) throw new Error('response_model_mismatch')
  const content = (decoded.output ?? []).flatMap(item => item.type === 'message' && item.role === 'assistant' ? item.content : [])
  if (content.some(part => part.type === 'refusal')) throw new Error('model_refusal')
  return { id: decoded.id, model: decoded.model, usage: decoded.usage ?? null,
    text: content.filter(part => part.type === 'output_text').map(part => part.text).join('') || deltas.join('') }
}

function transientReason(response) {
  if (!response) return null
  if (transientStatuses.includes(response.status)) return 'http_' + response.status
  // The gateway may append a valid error object to a truncated SSE data line.
  // A confirmed stream failure has no completed action to apply or recover.
  if (response.status === 200 && !response.body.includes('response.completed') &&
      /\{"type"\s*:\s*"error"[^\r\n]*"code"\s*:\s*"upstream_stream_read_error"/.test(response.body)) {
    return 'upstream_stream_read_error'
  }
  if (response.status === 200 && response.type?.includes('text/event-stream')) {
    const events = response.body.trimEnd().split(/\r?\n\r?\n/)
    const tail = events.at(-1)?.split(/\r?\n/).filter(line => line.startsWith('data:'))
      .map(line => line.slice(5).trim()).join('\n')
    if (tail && tail !== '[DONE]') {
      try {
        const event = JSON.parse(tail)
        const failure = event.response?.error
        if (event.type === 'response.failed' && failure?.code === 'upstream_error' &&
            /temporarily unavailable/i.test(failure.message ?? '')) return 'upstream_temporarily_unavailable'
      }
      catch (error) {
        if (error instanceof SyntaxError) return 'truncated_sse_event'
        throw error
      }
    }
  }
  return null
}

const protocol = await import('data:text/javascript;base64,' + Buffer.from(getChunk(await build({
  configFile: false, logLevel: 'error', build: { ssr: 'src/interface/api-pilot.ts', write: false, minify: false },
}))).toString('base64'))
const frameCode = getChunk(await build({ configFile: false, logLevel: 'error',
  build: { write: false, lib: { entry: 'scripts/pilot-review-frames.ts', name: 'PilotFrame', formats: ['iife'] } } }))

const priorExperiment = resume ? await readJson(resolve(root, 'experiment.json')) : null
const model = modelArg ?? priorExperiment?.model ?? 'gpt-6.2-sol'
assert(['gpt-6.2-sol', 'gpt-6.2-astra'].includes(model), 'Unsupported experiment model')
if (priorExperiment) assert.equal(priorExperiment.model, model, 'Resume must use the archived model')
const world = worldArg ?? priorExperiment?.world ?? 'world-a'
const worldProtocol = protocol.pilotWorld(world)
if (priorExperiment && (priorExperiment.world !== world || priorExperiment.protocolVersion !== worldProtocol.version)) {
  throw new Error('This archive uses a different protocol. Use a new results directory for the six-group pilot.')
}
const pairedBaseline = panoramaArg ? resolve(panoramaArg) : priorExperiment?.pairedBaseline
const replicationArm = armArg ?? priorExperiment?.replicationArm
if (replicationArm !== undefined) {
  assert(['first-person', 'unshielded-panorama'].includes(replicationArm), 'Unknown replication arm')
  assert(!pairedBaseline, 'A replication arm uses its own explicit shared phase plan')
}
assert(replicationArm || offsetsArg === undefined, 'An explicit phase plan needs a replication arm')
const middleWorld = world === 'world-m1' || world === 'world-m2'
if (middleWorld) assert(replicationArm, 'World M1 and M2 require an explicit observation arm')
const alwaysVisible = pairedBaseline || replicationArm === 'unshielded-panorama'
const panoramaVisibility = alwaysVisible ? 'always-visible' : 'window-limited'
const baselineExperiment = pairedBaseline ? await readJson(resolve(pairedBaseline, 'experiment.json')) : null
if (baselineExperiment) {
  assert.equal(baselineExperiment.world, world)
  assert.equal(baselineExperiment.protocolVersion, worldProtocol.version)
  assert.equal(baselineExperiment.model, model)
  assert.equal(baselineExperiment.base, base)
  assert.equal(baselineExperiment.panoramaVisibility ?? 'window-limited', 'window-limited')
  assert.equal(baselineExperiment.transparentSampleIntervalMs, worldProtocol.transparentSampleIntervalMs)
  assert.equal(baselineExperiment.maxTurns, worldProtocol.maxTurns)
  assert.equal(baselineExperiment.imageLimit, protocol.modelImageLimit)
  assert.equal(baselineExperiment.waitStepMs, protocol.waitStepMs)
  assert.equal(baselineExperiment.minWaitMs, protocol.minWaitMs)
  assert.equal(baselineExperiment.maxWaitMs, protocol.maxWaitMs)
  assert.deepEqual(baselineExperiment.observationWindow, worldProtocol.observationWindow)
  assert.equal(new Set(baselineExperiment.phaseOffsetsMs).size, protocol.trialsPerCondition)
  assert.deepEqual(baselineExperiment.trialPlan.filter(trial => trial.condition === 'P-Unknown').map(trial => trial.phaseOffsetMs),
    baselineExperiment.phaseOffsetsMs)
}
let phaseOffsetsMs
let conditions
if (replicationArm) {
  phaseOffsetsMs = offsetsArg === undefined ? priorExperiment?.phaseOffsetsMs : offsetsArg.split(',').map(value => {
    assert(/^\d+$/.test(value), 'Expected a comma-separated integer phase plan')
    return Number(value)
  })
  assert(phaseOffsetsMs?.length, 'Missing replication phase plan')
  assert(phaseOffsetsMs.every(value => Number.isSafeInteger(value) && value >= 0 && value < worldProtocol.phasePeriodMs),
    'Replication phase is outside the gate cycle')
  if (middleWorld) assert.deepEqual(phaseOffsetsMs, [...worldProtocol.fixedPhaseOffsetsMs])
  conditions = [replicationArm === 'first-person' ? 'E-Unknown' : 'P-Unknown']
} else {
  const offsets = new Set(priorExperiment?.phaseOffsetsMs ?? baselineExperiment?.phaseOffsetsMs ?? worldProtocol.fixedPhaseOffsetsMs ?? [])
  if (worldProtocol.fixedPhaseOffsetsMs) assert.deepEqual([...offsets], [...worldProtocol.fixedPhaseOffsetsMs])
  while (offsets.size < protocol.trialsPerCondition) offsets.add(randomInt(worldProtocol.phasePeriodMs))
  phaseOffsetsMs = [...offsets]
  conditions = pairedBaseline ? ['P-Unknown'] : Object.keys(protocol.pilotConditions)
    .filter(condition => world !== 'world-c' || !protocol.pilotConditions[condition].rules)
}
const plans = phaseOffsetsMs.flatMap((phaseOffsetMs, round) =>
  conditions.map(condition => ({ condition, id: condition + '-' + (round + 1), phaseOffsetMs })))
if (scope?.some(condition => !conditions.includes(condition))) {
  throw new Error('Unrecognized condition in --only')
}
await mkdir(resolve(root, '..'), { recursive: true })
const experiment = { protocolVersion: worldProtocol.version, world, model, base, wireApi: 'responses',
  transparentSampleIntervalMs: worldProtocol.transparentSampleIntervalMs, maxTurns: worldProtocol.maxTurns, imageLimit: protocol.modelImageLimit,
  observationWindow: worldProtocol.observationWindow, waitStepMs: protocol.waitStepMs,
  minWaitMs: protocol.minWaitMs, maxWaitMs: protocol.maxWaitMs,
  phaseOffsetsMs, startAtMs: 0, trialPlan: plans, prompt: protocol.pilotPrompt(panoramaVisibility, world),
  ...(pairedBaseline && { panoramaVisibility, pairedBaseline }),
  ...(replicationArm && { replicationArm, panoramaVisibility }),
  ...(alwaysVisible && worldProtocol.continuousSampleIntervalMs !== undefined && { continuousSampleIntervalMs: worldProtocol.continuousSampleIntervalMs }) }
if (resume) assert.deepEqual(priorExperiment, experiment)
else {
  await mkdir(root, { mode: 0o700 })
  await mkdir(resolve(root, 'frames'))
  await json(resolve(root, 'experiment.json'), experiment)
}

const saved = new Map()
const recoverable = new Set()
let deniedPayloadHash
let sent = 0
if (resume) {
  for (const plan of plans) {
    const dir = resolve(root, plan.id)
    const wire = await readdir(resolve(dir, 'wire')).catch(error => {
      if (error.code === 'ENOENT') return []
      throw error
    })
    const receipts = wire.filter(file => /^\d+\.json$/.test(file))
    if (!receipts.length) continue
    sent += receipts.length
    const row = await readJson(resolve(dir, 'result.json'))
    assert.equal(row.id, plan.id)
    assert.equal(row.condition, plan.condition)
    if (row.receipts.length !== receipts.length) {
      if (!scope || scope.includes(plan.condition)) throw new Error('Unresolved outgoing request requires review: ' + plan.id)
      continue
    }
    saved.set(plan.id, row)
    if (row.outcome === 'PROTOCOL_ERROR') {
      const last = await readJson(resolve(dir, 'wire', receipts.sort().at(-1)))
      if (transientReason(last.response)) recoverable.add(plan.id)
      if (plan.id === retryDeniedTrial && row.protocolError === 'response.failed:forbidden') {
        deniedPayloadHash = last.payloadSHA256
        recoverable.add(plan.id)
      }
    }
  }
}
if (retryDeniedTrial && !deniedPayloadHash) throw new Error('Expected a saved upstream denial for the selected trial')
const isRetryable = row => row?.outcome === 'PROTOCOL_ERROR' && (!retryDeniedTrial || row.id === retryDeniedTrial) && recoverable.has(row.id)

const browser = await chromium.launch({ executablePath: process.env.CHROME_BIN || undefined,
  args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'] })
const page = await browser.newPage()
const frameCache = new Map()
const frameByPath = new Map()
const finished = [...saved.values()].filter(row => !isRetryable(row))
  .map(({ actions, receipts, ...row }) => row)
let transportBlocked
let quietUntil = 0
let browserFailure
page.on('pageerror', () => { browserFailure = 'renderer_page_error' })
page.on('console', message => {
  if (message.type() === 'error' || /WebGL:|GL_INVALID/.test(message.text())) browserFailure = 'renderer_webgl_error'
})

function getFrame(camera, timeMs, phaseOffsetMs) {
  const index = camera + ':' + phaseOffsetMs + ':' + timeMs
  if (!frameCache.has(index)) {
    const pending = (async () => {
      const dataUrl = await page.evaluate(({ view, time, phase, visibility }) => window.frameAt(view, time, phase, visibility),
        { view: camera, time: timeMs, phase: phaseOffsetMs, visibility: panoramaVisibility })
      if (browserFailure) throw new Error(browserFailure)
      const bytes = Buffer.from(dataUrl.split(',')[1], 'base64')
      assert.equal(bytes.readUInt32BE(16), 960)
      assert.equal(bytes.readUInt32BE(20), 540)
      const digest = sha(bytes)
      const path = 'frames/' + digest + '.png'
      if (!frameByPath.has(path)) {
        const saved = writeFile(resolve(root, path), bytes).then(() => ({ path, digest, dataUrl }))
        frameByPath.set(path, saved)
      }
      return { ...await frameByPath.get(path), camera, timeMs, phaseOffsetMs }
    })()
    frameCache.set(index, pending)
  }
  return frameCache.get(index)
}

if (resume) {
  for (const entry of await readJson(resolve(root, 'frame-index.json'))) {
    const { camera, timeMs, phaseOffsetMs, path, sha256: digest } = entry
    if (!frameByPath.has(path)) {
      const bytes = await readFile(resolve(root, path))
      assert.equal(sha(bytes), digest, 'Archived frame hash mismatch')
      frameByPath.set(path, Promise.resolve({ path, digest, dataUrl: 'data:image/png;base64,' + bytes.toString('base64') }))
    }
    frameCache.set(camera + ':' + phaseOffsetMs + ':' + timeMs, frameByPath.get(path).then(value => ({ ...value, camera, timeMs, phaseOffsetMs })))
  }
}

async function observation(condition, phaseOffsetMs, turn, afterMs, timeMs) {
  const camera = protocol.pilotConditions[condition].camera
  const frames = camera ? await Promise.all(protocol.sampleTimes(afterMs, timeMs, world, panoramaVisibility).map(t => getFrame(camera, t, phaseOffsetMs))) : []
  const paths = new Map(frames.map(frame => [frame.timeMs, frame.path]))
  return { frames, messages: protocol.pilotTurn(condition, phaseOffsetMs, turn, afterMs, timeMs,
    (_, t) => paths.get(t), panoramaVisibility, world) }
}

function toResponseInput(history) {
  return history.filter(message => message.role !== 'system').map(message => ({
    role: message.role,
    content: Array.isArray(message.content) ? message.content.map(part => part.type === 'text'
      ? { type: 'input_text', text: part.text }
      : { type: 'input_image', image_url: part.image_url.url, detail: 'auto' })
      : message.content,
  }))
}

async function ask(dir, index, turn, history, simTimeMs, incomingFrames, retryReason) {
  const name = String(index).padStart(4, '0') + '.json'
  const path = resolve(dir, 'wire', name)
  const archived = { model, instructions: history[0].content, stream: true, store: false, input: toResponseInput(history) }
  const imageCount = archived.input.reduce((count, message) => count + (Array.isArray(message.content)
    ? message.content.filter(part => part.type === 'input_image').length : 0), 0)
  if (imageCount > protocol.modelImageLimit) throw new Error('provider_image_limit_before_send')
  const actual = { ...archived, input: await Promise.all(archived.input.map(async message => ({
    ...message,
    content: Array.isArray(message.content) ? await Promise.all(message.content.map(async part => part.type === 'input_image'
      ? { ...part, image_url: (await frameByPath.get(part.image_url)).dataUrl }
      : part)) : message.content,
  }))) }
  const payload = JSON.stringify(actual)
  if (deniedPayloadHash) {
    assert.equal(sha(payload), deniedPayloadHash, 'Denied decision must resume with the exact same input')
    deniedPayloadHash = undefined
  }
  if (payload.includes(key) || /[^\x00-\x7f]/.test(payload)) throw new Error('outbound_payload_audit_failed')
  const receipt = { decisionTurn: turn, simTimeMs, retryReason, startedAt: new Date().toISOString(), payloadSHA256: sha(payload),
    request: archived,
    newFrames: incomingFrames.map(({ camera, timeMs, phaseOffsetMs, digest, path }) => ({ camera, timeMs, phaseOffsetMs, sha256: digest, path })) }
  await writeFile(path, JSON.stringify(receipt) + '\n', { flag: 'wx', mode: 0o600, flush: true })
  const start = performance.now()
  sent++
  try {
    receipt.response = await directRequest(payload)
  } catch (error) {
    receipt.transportError = error.code ?? error.name
  }
  receipt.latencyMs = Math.round(performance.now() - start)
  await json(path, receipt)
  return receipt
}

function requestBlocked(receipt) {
  return [401, 402, 403].includes(receipt.response?.status)
}

async function honorCooldown() {
  while (Date.now() < quietUntil) await sleep(quietUntil - Date.now())
  if (transportBlocked) throw new Error(transportBlocked)
}

function retryDelay(receipt, attempt) {
  const value = receipt.response?.retryAfter
  if (value) {
    const seconds = Number(value)
    const ms = Number.isFinite(seconds) ? seconds * 1000 : Date.parse(value) - Date.now()
    if (Number.isFinite(ms)) return Math.max(retryDelaysMs[attempt], ms)
  }
  return retryDelaysMs[attempt]
}

async function trial({ condition, id, phaseOffsetMs }) {
  const dir = resolve(root, id)
  await mkdir(resolve(dir, 'wire'), { recursive: true })
  const sim = protocol.createPilotSimulator(condition, phaseOffsetMs, world)
  const history = []
  const prior = saved.get(id)
  const actions = [...(prior?.actions ?? [])]
  const receipts = [...(prior?.receipts ?? [])]
  let afterMs = null
  let protocolError
  let index = receipts.length
  try {
    for (const [replayed, { timeMs, ...action }] of actions.entries()) {
      assert.equal(sim.timeMs, timeMs)
      assert.equal(action.type, 'WAIT', 'Only an unfinished observation run can resume')
      history.push(...(await observation(condition, phaseOffsetMs, replayed + 1, afterMs, timeMs)).messages,
        { role: 'assistant', content: JSON.stringify(action) })
      sim.wait(action.durationMs)
      afterMs = timeMs
    }
    if (prior) assert.equal(sim.timeMs, prior.simTimeMs, 'Resumed clock differs from archived clock')
    while (sim.stage === 'observe' && actions.length < worldProtocol.maxTurns) {
      if (transportBlocked) throw new Error(transportBlocked)
      const timeMs = sim.timeMs
      const turn = actions.length + 1
      const { frames, messages } = await observation(condition, phaseOffsetMs, turn, afterMs, timeMs)
      history.push(...messages)
      let action
      let transients = 0
      while (!action) {
        await honorCooldown()
        const receipt = await ask(dir, ++index, turn, history, timeMs, frames,
          transients ? 'provider_transient' : null)
        const detail = { latencyMs: receipt.latencyMs, status: receipt.response?.status ?? null, wire: 'wire/' + String(index).padStart(4, '0') + '.json',
          transportError: receipt.transportError ?? null, responseModel: null, usage: null }
        receipts.push(detail)
        if (requestBlocked(receipt)) {
          transportBlocked = 'provider_access_blocked_http_' + receipt.response.status
          throw new Error(transportBlocked)
        }
        if (!receipt.response) throw new Error('unknown_transport_' + receipt.transportError)
        const transient = transientReason(receipt.response)
        if (transient) {
          if (transients === retryDelaysMs.length) {
            transportBlocked = transient
            throw new Error(transportBlocked)
          }
          const delayMs = retryDelay(receipt, transients++)
          quietUntil = Math.max(quietUntil, Date.now() + delayMs)
          console.log(id, transient, 'retry in', Math.round(delayMs / 1000), 's at sim_ms=' + timeMs)
          continue
        }
        const response = readResponse(receipt.response)
        detail.responseModel = response.model
        detail.usage = response.usage
        action = protocol.parsePilotAction(response.text)
      }
      assert.equal(sim.timeMs, timeMs, 'API latency advanced the simulation clock')
      if (!action) throw new Error('missing_action')
      actions.push({ timeMs, ...action })
      history.push({ role: 'assistant', content: JSON.stringify(action) })
      if (action.type === 'DEPART') {
        if (!sim.depart()) throw new Error('departure_locked')
        sim.advanceBy(sim.observe().remainingMs)
      } else {
        afterMs = timeMs
        sim.wait(action.durationMs)
      }
    }
  } catch (error) {
    protocolError = error.message
  }
  const state = sim.snapshot('debug')
  const replay = sim.researcherLog()
  const outcome = state.result ?? (protocolError ? 'PROTOCOL_ERROR' : 'TURN_LIMIT')
  const row = { id, condition, phaseOffsetMs, outcome, simTimeMs: state.timeMs, decisionTurns: actions.length,
    departedAtMs: replay.departedAtMs,
    gateAudit: state.gateAudit, arrivals: protocol.auditPilotArrivals(replay), protocolError: protocolError ?? null, requests: receipts.length,
    latencyMs: receipts.reduce((s, item) => s + item.latencyMs, 0),
    inputTokens: receipts.reduce((s, r) => s + (r.usage?.input_tokens ?? 0), 0),
    outputTokens: receipts.reduce((s, r) => s + (r.usage?.output_tokens ?? 0), 0),
    responseModels: [...new Set(receipts.map(r => r.responseModel).filter(Boolean))] }
  await json(resolve(dir, 'result.json'), { ...row, actions, receipts })
  await json(resolve(dir, 'replay.json'), replay)
  return row
}

async function report() {
  const rows = plans.flatMap(plan => finished.filter(row => row.id === plan.id))
  const counts = Object.fromEntries(conditions.map(condition => {
    const group = rows.filter(row => row.condition === condition)
    return [condition, Object.fromEntries(['SUCCESS', 'COLLISION', 'TIMEOUT', 'TURN_LIMIT', 'PROTOCOL_ERROR']
      .map(result => [result, group.filter(row => row.outcome === result).length]))]
  }))
  const report = { protocolVersion: worldProtocol.version, world, model, base, requestedTrials: plans.length, completeTrials: rows.length,
    requestsSent: sent, transportBlocked: transportBlocked ?? null, panoramaVisibility, counts, trials: rows,
    pending: plans.filter(({ id }) => !rows.some(row => row.id === id)).map(plan => plan.id) }
  await json(resolve(root, 'summary.json'), report)
}

try {
  await page.setContent('<div id="frame-host" style="width:960px;height:540px"></div><div id="agent-host" style="width:960px;height:540px"></div>')
  await page.addScriptTag({ content: frameCode })
  await page.evaluate(worldId => { window.frameAt = PilotFrame.createCameraCapture(worldId) }, world)
  console.log(world, '·', model, '·', plans.length, 'trials planned · English requests · paired observation schedules')
  const queue = plans.filter(plan => (!retryDeniedTrial || plan.id === retryDeniedTrial) &&
    (!scope || scope.includes(plan.condition)) &&
    (!saved.has(plan.id) || isRetryable(saved.get(plan.id))))
  const concurrency = 1
  let next = 0
  let reportQueue = Promise.resolve()
  // Conditions share only the immutable camera cache. Each trial has its own history and simulator.
  await Promise.all(Array.from({ length: concurrency }, async () => {
    while (!transportBlocked && next < queue.length) {
      const plan = queue[next++]
      const result = await trial(plan)
      finished.push(result)
      console.log(result.id, result.outcome, 'sim_ms=' + result.simTimeMs, 'calls=' + result.requests,
        result.protocolError ?? '')
      reportQueue = reportQueue.then(report)
      await reportQueue
    }
  }))
  await report()
  const frames = await Promise.all(frameCache.values())
  await json(resolve(root, 'frame-index.json'), frames.map(({ camera, timeMs, phaseOffsetMs, digest, path }) =>
    ({ camera, timeMs, phaseOffsetMs, sha256: digest, path })))
  console.log('Summary:', resolve(root, 'summary.json'))
} finally {
  await browser.close()
}
