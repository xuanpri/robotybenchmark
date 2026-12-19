import assert from 'node:assert/strict'
import { execFileSync } from 'node:child_process'
import { createHash } from 'node:crypto'
import { mkdir, readFile, rename, unlink, writeFile } from 'node:fs/promises'
import { resolve } from 'node:path'
import { fileURLToPath } from 'node:url'
import { setTimeout as wait } from 'node:timers/promises'
import { chromium } from 'playwright'
import { build } from 'vite'

const [credentialPath, destination] = process.argv.slice(2)
assert(credentialPath && destination, 'Usage: node scripts/run-api-experiment.mjs <credential TOML> <output dir> [--offline | --plan-only] [--model=ID] [--fire2 | --fire3 | --fire4 | --fire5 [--case=1|2]] [--extra-visual=N | --visual-rounds=N] [--ignition-order=A,B,...] [--baseline=<original directory>]')
const offline = process.argv.includes('--offline')
const planOnly = process.argv.includes('--plan-only')
assert(!(offline && planOnly), 'Select one local verification mode')
const fire2 = process.argv.includes('--fire2')
const fire3 = process.argv.includes('--fire3')
const fire4 = process.argv.includes('--fire4')
const fire5 = process.argv.includes('--fire5')
assert([fire2, fire3, fire4, fire5].filter(Boolean).length <= 1, 'Select one experiment layout')
const caseArgument = process.argv.slice(4).find(arg => arg.startsWith('--case='))
const selectedCase = caseArgument?.slice('--case='.length)
assert(!caseArgument || (fire5 && ['1', '2'].includes(selectedCase)), 'Select Fire5 case 1 or 2')
const selectedSide = { '1': 'A', '2': 'B' }[selectedCase]
const paired = fire4 || fire5
const scenarioId = fire5 ? 'fire5' : fire4 ? 'fire4' : fire3 ? 'fire3' : fire2 ? 'fire2' : 'fire1'
const visualRepeat = process.argv.slice(4).find(arg => arg.startsWith('--extra-visual='))
const extraVisual = visualRepeat ? Number(visualRepeat.split('=')[1]) : 0
assert(!visualRepeat || ((scenarioId === 'fire1' || fire4 || (fire5 && selectedSide)) && Number.isSafeInteger(extraVisual) && extraVisual > 0), 'Invalid visual repeat count')
const visualArgument = process.argv.slice(4).find(arg => arg.startsWith('--visual-rounds='))
const visualRounds = visualArgument ? Number(visualArgument.slice('--visual-rounds='.length)) : 0
assert(!visualArgument || (!visualRepeat && Number.isSafeInteger(visualRounds) && visualRounds > 0 && (!fire5 || selectedSide)), 'Invalid visual round count')
const ignitionArgument = process.argv.slice(4).find(arg => arg.startsWith('--ignition-order='))
const requestedIgnition = ignitionArgument?.slice('--ignition-order='.length).split(',')
assert(!requestedIgnition || (fire4 && visualRounds && requestedIgnition.length === visualRounds &&
  requestedIgnition.every(side => side === 'A' || side === 'B')), 'Invalid Fire4 ignition schedule')
const modelArgument = process.argv.slice(4).find(arg => arg.startsWith('--model='))
const baselineDirectory = process.argv.slice(4).find(arg => arg.startsWith('--baseline='))?.slice('--baseline='.length)
const interval = Number(process.env.FIRE_ESCAPE_REQUEST_INTERVAL_MS ?? 3200)
assert(Number.isSafeInteger(interval) && interval >= 0, 'Invalid request spacing')
const workers = Number(process.env.FIRE_ESCAPE_WORKERS ?? 3)
assert(Number.isSafeInteger(workers) && workers >= 1 && workers <= 3, 'Invalid worker count')
const stream = process.env.FIRE_ESCAPE_STREAM === '1'
const conditionFilter = process.env.FIRE_ESCAPE_CONDITION
const roundFilter = process.env.FIRE_ESCAPE_ROUND === undefined ? undefined : Number(process.env.FIRE_ESCAPE_ROUND)
const timeoutMs = Number(process.env.FIRE_ESCAPE_REQUEST_TIMEOUT_MS ?? 150_000)
assert(Number.isSafeInteger(timeoutMs) && timeoutMs >= 1_000 && timeoutMs <= 300_000, 'Invalid request timeout')
const retryLimit = Number(process.env.FIRE_ESCAPE_RETRY_LIMIT ?? 2)
assert(Number.isSafeInteger(retryLimit) && retryLimit >= 0 && retryLimit <= 3, 'Invalid retry count')
const root = fileURLToPath(new URL('../', import.meta.url))
const output = resolve(destination)
const review = resolve(root, 'evidence', scenarioId === 'fire1' ? 'api-input-review' : `${scenarioId}-api-input-review`)
const hash = bytes => createHash('sha256').update(bytes).digest('hex')
const load = async path => {
  try { return JSON.parse(await readFile(path, 'utf8')) }
  catch (error) { if (error.code === 'ENOENT') return null; throw error }
}
async function save(path, data) {
  const temp = path + '.partial'
  await writeFile(temp, JSON.stringify(data, null, 2) + '\n', { mode: 0o600 })
  await rename(temp, path)
}

async function bundle(file, name, format = 'es') {
  const result = await build({
    root, configFile: false, logLevel: 'error',
    build: { write: false, lib: { entry: resolve(root, file), formats: [format], name } },
  })
  const chunk = [result].flat().flatMap(entry => entry.output).find(asset => asset.type === 'chunk' && asset.isEntry)
  assert(chunk)
  return chunk.code
}
const importBundle = code => import('data:text/javascript;base64,' + Buffer.from(code).toString('base64'))
const [protocol, scenario, simulator, captureCode] = await Promise.all([
  bundle('src/experiment.ts').then(importBundle),
  bundle('src/scenario.ts').then(importBundle),
  bundle('src/simulator.ts').then(importBundle),
  bundle('scripts/api-experiment-render.ts', 'EscapeCapture', 'iife'),
])
const { experimentModel: defaultModel, experimentApiBase: base, experimentConditions: conditions, trialsPerCondition, experimentInput } = protocol
const model = modelArgument ? modelArgument.slice('--model='.length) : defaultModel
assert([defaultModel, 'gpt-6.3-astra'].includes(model), 'Unknown experiment model')
const { createExpanded, createFire2, createFire3, createFire4, createFire5, auditScenario } = scenario
const { initialState, step, actions, exitAt } = simulator
const createPair = fire5 ? createFire5 : createFire4
const defaultWorld = paired ? createPair('A') : fire3 ? createFire3() : fire2 ? createFire2() : createExpanded()
const worlds = paired ? { A: defaultWorld, B: createPair('B') } : { default: defaultWorld }
const approvalBytes = await readFile(resolve(review, 'input-manifest.json'))
const approved = JSON.parse(approvalBytes)
const approvedCases = paired ? approved.variants : { default: approved }
const approvedImages = new Map()
for (const [side, variant] of Object.entries(approvedCases)) {
  for (const frame of variant.frames) {
    const bytes = await readFile(resolve(review, frame.path))
    assert.equal(hash(bytes), frame.sha256)
    approvedImages.set(`${side}:${frame.step}:${frame.camera}`, 'data:image/png;base64,' + bytes.toString('base64'))
  }
}
assert.equal(approved.model, defaultModel)
assert.equal(approved.apiBase, base)
assert.equal(approved.trialsPerCondition, trialsPerCondition)
assert.equal(approved.layout, defaultWorld.layout.name)
if (fire4) {
  assert.deepEqual(approved.ignitionOrder, ['A', 'B', 'A'])
  assert.equal(approvedImages.get('A:0:first-person'), approvedImages.get('B:0:first-person'))
  assert(approvedImages.get('A:0:smoke-overview') !== approvedImages.get('B:0:smoke-overview'))
}
if (fire5) {
  assert.deepEqual(approved.hazardOrder, ['A', 'B', 'A'])
  assert(approvedImages.get('A:0:first-person') !== approvedImages.get('B:0:first-person'))
  assert.equal(approvedImages.get('A:0:smoke-overview'), approvedImages.get('B:0:smoke-overview'))
}

const visualOnly = Boolean(extraVisual || visualRounds || scenarioId !== 'fire1')
const trialConditions = Object.keys(conditions).filter(id => !visualOnly || (conditions[id].camera && !conditions[id].rules))
assert(!conditionFilter || trialConditions.includes(conditionFilter), 'Condition is unavailable for this experiment')
const rounds = extraVisual || visualRounds || trialsPerCondition
const ignitionOrder = requestedIgnition ?? (fire4 && (extraVisual || visualRounds)
  ? Array.from({ length: rounds }, (_, index) => ((extraVisual ? trialsPerCondition : 0) + index) % 2 === 0 ? 'A' : 'B')
  : approved.ignitionOrder)
const hazardOrder = selectedSide ? Array(rounds).fill(selectedSide) : approved.hazardOrder
const trials = Array.from({ length: rounds }, (_, index) => {
  const round = index + 1 + (extraVisual ? trialsPerCondition : 0)
  const variant = fire5 ? { hazardSide: hazardOrder[index] } : fire4 ? { ignition: ignitionOrder[index] } : {}
  return trialConditions.map(condition => ({ condition, round, id: `${condition}-run-${round}`, ...variant }))
}).flat()
assert(roundFilter === undefined || trials.some(trial => trial.round === roundFilter), 'Round is unavailable for this experiment')
await mkdir(output, { recursive: true })
const manifest = {
  model, base, layout: defaultWorld.layout.name, trials, offline, approvalSha256: hash(approvalBytes),
  captureSha256: hash(captureCode), maxActions: defaultWorld.maxSteps, concurrency: offline ? 1 : visualRounds ? workers : 3,
  ...(scenarioId !== 'fire1' || visualRounds ? { scenarioId } : {}),
  ...(visualRounds ? { visualRounds } : {}),
  ...(fire4 ? { ignitionOrder } : {}),
  ...(fire5 ? { hazardOrder, ...(selectedCase ? { case: Number(selectedCase) } : {}) } : {}),
  ...(interval !== 3200 ? { requestIntervalMs: interval } : {}),
}
const manifestPath = resolve(output, 'experiment.json')
const previous = await load(manifestPath)
if (previous) assert.deepEqual(previous, manifest)
else await save(manifestPath, manifest)
if (planOnly) {
  console.log(`Planned ${trials.length} trials for ${model}. Model API requests: 0.`)
  process.exit(0)
}

const key = offline ? '' : execFileSync('python3', ['-c', `
import sys, tomllib
from urllib.parse import urlsplit
with open(sys.argv[1], 'rb') as stream:
    provider = tomllib.load(stream)['model_providers']['OpenAI']
actual, expected = urlsplit(provider['base_url']), urlsplit(sys.argv[2])
assert (actual.scheme, actual.hostname, actual.port) == (expected.scheme, expected.hostname, expected.port)
assert provider['wire_api'] == 'responses'
secret = provider['experimental_bearer_token'].strip()
assert secret and '\\n' not in secret and '\\r' not in secret
sys.stdout.write(secret)
`, credentialPath, base], { encoding: 'utf8', stdio: ['ignore', 'pipe', 'pipe'] })

function decodeResponse(body, contentType) {
  let response
  if (contentType.includes('text/event-stream') || /^\s*(?:event:|data:|:)/.test(body)) {
    for (const record of body.split(/\r?\n\r?\n/)) {
      const data = record.split(/\r?\n/).filter(line => line.startsWith('data:')).map(line => line.slice(5).trim()).join('\n')
      if (!data || data === '[DONE]') continue
      const event = JSON.parse(data)
      if (event.type === 'response.completed') response = event.response
      if (['error', 'response.failed', 'response.incomplete'].includes(event.type)) {
        throw Error(event.code ?? event.response?.error?.code ?? event.type)
      }
    }
  } else response = JSON.parse(body)
  if (response?.status !== 'completed' || !response.id) throw Error('response_not_completed')
  const responseModel = String(response.model)
  if (responseModel !== model && !(responseModel.startsWith(model + '-') &&
    /^\d{4}-\d{2}-\d{2}$/.test(responseModel.slice(model.length + 1)))) throw Error('response_model_mismatch')
  const parts = (response.output ?? []).flatMap(item => item.role === 'assistant' ? item.content : [])
  return {
    id: response.id, model: response.model, usage: response.usage ?? null,
    text: parts.filter(part => part.type === 'output_text').map(part => part.text).join(''),
  }
}

function actionOf(text) {
  const value = JSON.parse(text)
  if (value && typeof value === 'object' && Object.keys(value).length === 1 && actions.includes(value.action)) return value.action
  throw Error('invalid_action')
}

function toWire(input) {
  return {
    model, store: false, instructions: input.messages[0].content,
    input: [{ role: 'user', content: input.messages[1].content.map(part => part.type === 'text'
      ? { type: 'input_text', text: part.text }
      : { type: 'input_image', image_url: part.image_url.url }) }],
  }
}

let nextRequestAt = 0
async function provider(request, onAttempt, retryLimit = 3) {
  const delays = [0, 8000, 20000, 45000]
  for (const delay of delays.slice(0, retryLimit + 1)) {
    if (delay) await wait(delay)
    if (visualOnly) {
      const now = performance.now()
      const slot = Math.max(now, nextRequestAt)
      nextRequestAt = slot + interval
      if (slot > now) await wait(slot - now)
    }
    const start = performance.now()
    let status, retryAfter = 0, error, text, response, retryable = false
    try {
      const reply = await fetch(base + '/v1/responses', {
        method: 'POST', redirect: 'error', signal: AbortSignal.timeout(timeoutMs),
        headers: { 'Content-Type': 'application/json', Authorization: 'Bearer ' + key },
        body: JSON.stringify(stream ? { ...request, stream: true } : request),
      })
      status = reply.status
      retryAfter = Number(reply.headers.get('retry-after')) || 0
      const body = (await reply.text()).replaceAll(key, '[REDACTED]')
      if (!reply.ok) {
        error = 'http_' + status
        retryable = [408, 429, 500, 502, 503, 504].includes(status)
        try {
          const parsed = JSON.parse(body)
          text = String(parsed.error?.message ?? '').slice(0, 280)
        } catch { text = body.slice(0, 280) }
      } else {
        try { response = decodeResponse(body, reply.headers.get('content-type') ?? '') }
        catch (failure) {
          error = failure.message
          retryable = /upstream_stream_read_error|temporarily unavailable|gateway_concurrency_limit/i.test(body)
          if (error === 'gateway_concurrency_limit') retryAfter = Math.max(retryAfter, 45)
        }
      }
    } catch (failure) {
      error = failure.name === 'TimeoutError' ? 'request_timeout' : 'connection_error'
      retryable = true
      text = [failure.name, failure.cause?.code].filter(Boolean).join(' ')
    }
    const attempt = { status, elapsedMs: Math.round(performance.now() - start), error, text, response,
      ...(stream ? { stream: true } : {}) }
    await onAttempt(attempt)
    if (response || !retryable || delay === delays[retryLimit]) return attempt
    if (retryAfter) await wait(Math.min(60, retryAfter) * 1000)
  }
}

const browser = await chromium.launch({
  executablePath: process.env.CHROME_BIN || undefined,
  args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'],
})
const page = await browser.newPage({ viewport: { width: 1440, height: 900 } })
const renderErrors = []
page.on('pageerror', error => renderErrors.push(error.message))
page.on('console', message => { if (message.type() === 'error') renderErrors.push(message.text()) })
await page.setContent('<!doctype html><html><body></body></html>')
await page.addScriptTag({ content: captureCode })
await page.evaluate(({ id, sides }) => {
  window.experimentViews = Object.fromEntries(sides.map(side => [side, EscapeCapture.createCapture(id, side)]))
}, { id: scenarioId, sides: Object.keys(worlds) })

const imageCache = new Map()
function matchingExample(side, condition, state, history) {
  const example = approvedCases[side].cases[condition].examples[state.step]
  if (!example) return undefined
  const { action_history } = JSON.parse(example.messages[1].content[0].text)
  return JSON.stringify(action_history) === JSON.stringify(history) ? example : undefined
}

async function capture(side, state, camera, example) {
  if (!camera) return undefined
  if (example) {
    return approvedImages.get(`${side}:${state.step}:${camera}`)
  }
  const cacheKey = `${side}:${camera}:${state.step}:${state.position.join(',')}:${state.heading}`
  if (imageCache.has(cacheKey)) return imageCache.get(cacheKey)
  const pending = page.evaluate(({ side, state, camera }) => window.experimentViews[side](state, camera), { side, state, camera })
  imageCache.set(cacheKey, pending)
  return pending
}

async function verifyBaseline(directory) {
  const originalBytes = await readFile(resolve(directory, 'experiment.json'))
  const original = JSON.parse(originalBytes)
  assert(!original.offline)
  for (const key of ['model', 'base', 'layout', 'scenarioId', 'case', 'approvalSha256', 'maxActions']) {
    assert.equal(manifest[key], original[key], `Baseline differs in ${key}`)
  }
  let frames = 0
  const mismatches = []
  for (const trial of original.trials.filter(trial => trialConditions.includes(trial.condition))) {
    const record = await load(resolve(directory, trial.id + '.json'))
    assert(record?.end, `Missing baseline episode ${trial.id}`)
    const side = trial.hazardSide ?? trial.ignition ?? 'default'
    const world = worlds[side]
    let state = initialState(world)
    for (const [index, turn] of record.turns.entries()) {
      const history = record.actions.slice(0, index)
      const camera = conditions[trial.condition].camera
      const png = await capture(side, state, camera, matchingExample(side, trial.condition, state, history))
      const request = toWire(experimentInput(world, trial.condition, history, png))
      const sameImage = turn.imageSha256 === hash(Buffer.from(png.split(',')[1], 'base64'))
      if (sameImage) assert.equal(turn.inputSha, hash(JSON.stringify(request)), `Baseline prompt differs for ${trial.id} step ${index}`)
      else mismatches.push({ id: trial.id, step: index })
      frames++
      if (index < record.actions.length) state = step(world, state, record.actions[index])
    }
    assert.equal(state.outcome, record.outcome)
    assert.equal(state.step, record.end.step)
  }
  assert.deepEqual(renderErrors, [])
  await save(resolve(output, 'baseline-verification.json'), { manifestSha256: hash(originalBytes), frames, mismatches })
  console.log(`Baseline screenshot check: ${frames - mismatches.length}/${frames} byte-identical.`)
}

async function run(trial, retries = 3) {
  const side = trial.hazardSide ?? trial.ignition ?? 'default'
  const world = worlds[side]
  const baseline = offline ? auditScenario(world).oracle.actions : undefined
  const resultPath = resolve(output, trial.id + '.json')
  const pendingFramePath = visualRounds && !offline ? resolve(output, trial.id + '.pending.png') : undefined
  const record = await load(resultPath) ?? { ...trial, startedAt: new Date().toISOString(), turns: [], actions: [] }
  if (record.outcome && !['incomplete', 'running'].includes(record.outcome)) return record
  let state = record.actions.reduce((current, action) => step(world, current, action), initialState(world))
  record.outcome = 'running'
  record.error = undefined
  while (state.outcome === 'running') {
    const { camera } = conditions[trial.condition]
    const example = matchingExample(side, trial.condition, state, record.actions)
    const savedTurn = record.turns[state.step]
    const savedPng = pendingFramePath && savedTurn?.imageSha256
      ? await readFile(pendingFramePath).catch(error => { if (error.code !== 'ENOENT') throw error })
      : undefined
    const sameFrame = savedPng && hash(savedPng) === savedTurn.imageSha256
    const png = sameFrame ? 'data:image/png;base64,' + savedPng.toString('base64') : await capture(side, state, camera, example)
    assert.deepEqual(renderErrors, [])
    const input = experimentInput(world, trial.condition, record.actions, png)
    const request = toWire(input)
    const text = request.input[0].content[0].text
    if (example) {
      assert.equal(input.messages[0].content, example.messages[0].content)
      assert.equal(text, example.messages[1].content[0].text)
    }
    const inputSha = hash(JSON.stringify(request))
    const turn = record.turns[state.step] ??= {
      step: state.step, inputSha, text, instructions: request.instructions,
      imageSha256: png ? hash(Buffer.from(png.split(',')[1], 'base64')) : null, attempts: [],
    }
    assert.equal(turn.inputSha, inputSha)
    let reply = turn.attempts.find(attempt => attempt.response)
    if (!reply && pendingFramePath && png && !sameFrame) {
      const temporary = pendingFramePath + '.partial'
      await writeFile(temporary, Buffer.from(png.split(',')[1], 'base64'), { mode: 0o600 })
      await rename(temporary, pendingFramePath)
      await save(resultPath, record)
    }
    if (!reply) reply = offline ? {
      status: 200, elapsedMs: 0,
      response: { id: 'offline', model, usage: null, text: JSON.stringify({ action: baseline[state.step] }) },
    } : await provider(request, async attempt => {
      turn.attempts.push(attempt)
      await save(resultPath, record)
      if (attempt.error) console.log(trial.id, 'step', state.step, attempt.error)
    }, retries)
    if (offline && turn.attempts.length === 0) turn.attempts.push(reply)
    if (!reply.response) {
      record.outcome = 'incomplete'
      record.error = reply.error
      break
    }
    let action
    try { action = actionOf(reply.response.text) }
    catch {
      record.outcome = 'invalid_action'
      record.error = 'invalid_action'
      break
    }
    // A request, retry, timeout or wall-clock delay cannot advance the simulator.
    state = step(world, state, action)
    if (paired && !record.firstBranch && state.position[1] === world.choke[1] &&
      Math.abs(state.position[0] - world.choke[0]) === 1) {
      const exit = state.position[0] < world.choke[0] ? 'A' : 'B'
      record.firstBranch = { exit, safe: exit !== side, step: state.step }
    }
    record.actions.push(action)
    await save(resultPath, record)
    if (record.actions.length % 8 === 0) console.log(trial.id, 'reached step', record.actions.length)
  }
  if (state.outcome !== 'running') record.outcome = state.outcome
  record.end = { step: state.step, smokePpm: state.smokePpm, position: state.position,
    exit: exitAt(world.layout, state.position) ?? null, decoyTrapTriggered: state.decoyTrapTriggered }
  record.finishedAt = new Date().toISOString()
  await save(resultPath, record)
  if (pendingFramePath && record.outcome !== 'incomplete') {
    await unlink(pendingFramePath).catch(error => { if (error.code !== 'ENOENT') throw error })
  }
  console.log(trial.id, record.outcome, state.step, record.error ?? '')
  return record
}

try {
  if (baselineDirectory) await verifyBaseline(baselineDirectory)
  if (offline) {
    const firstRound = extraVisual ? trialsPerCondition + 1 : 1
    for (const trial of trials.filter(trial => trial.round === firstRound ||
      (paired && !selectedCase && trial.round === firstRound + 1))) await run(trial, 0)
  } else {
    const queued = trials.filter(trial => (!conditionFilter || trial.condition === conditionFilter) &&
      (roundFilter === undefined || trial.round === roundFilter))
    let index = 0
    const worker = async () => {
      while (index < queued.length) {
        const trial = queued[index++]
        const record = await run(trial, retryLimit)
        if (workers === 1 && record.outcome === 'incomplete') break
      }
    }
    await Promise.all(Array.from({ length: workers }, worker))
  }
} finally {
  await browser.close()
}
