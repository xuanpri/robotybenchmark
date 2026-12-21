import assert from 'node:assert/strict'
import { execFileSync } from 'node:child_process'
import { createHash } from 'node:crypto'
import { existsSync } from 'node:fs'
import { mkdir, readFile, rename, writeFile } from 'node:fs/promises'
import { resolve } from 'node:path'
import { performance } from 'node:perf_hooks'
import { setTimeout as sleep } from 'node:timers/promises'
import { fileURLToPath, pathToFileURL } from 'node:url'
import { chromium } from 'playwright'
import { crossReport, crossTrialMetrics } from './cross-3-report.mjs'

const [credentialPath, outputPath, executablePath, ...options] = process.argv.slice(2)
assert(credentialPath && outputPath && executablePath, 'Usage: node scripts/run-cross-3-api.mjs <credential TOML> <output dir> <Chromium executable> [--model=<model>] [--world=world-cross-3|world-cross-3-hard] [--offline] [--retry-provider] [--only=<condition>] [--seed=<seed>] [--panorama=baseline|readability]')
const root = resolve(outputPath)
const base = 'https://home.conc.tech:9999'
const model = options.find(option => option.startsWith('--model='))?.slice('--model='.length) ?? 'gpt-6.2-sol'
assert(['gpt-6.2-sol', 'gpt-6.3-astra'].includes(model), 'Unknown Cross-3 model')
const offline = options.includes('--offline')
const retryProvider = options.includes('--retry-provider')
const pauseFile = process.env.CROSS3_PAUSE_FILE
const shouldPause = () => pauseFile && existsSync(pauseFile)
const pngOptimizer = process.env.CROSS3_PNG_OPTIMIZER
const nonStreaming = process.env.CROSS3_NON_STREAMING === '1'
const retrySchedule = [0, 8000, 20000, 45000]
const maxRequestAttempts = Number(process.env.CROSS3_MAX_REQUEST_ATTEMPTS ?? retrySchedule.length)
const lastRetryTurn = process.env.CROSS3_LAST_RETRY_TURN
assert(Number.isInteger(maxRequestAttempts) && maxRequestAttempts >= 1 && maxRequestAttempts <= retrySchedule.length,
  'Invalid API request attempt count')
const conditions = [['T-Known', 'T-Known'], ['E-Unknown', 'E-Unknown'], ['P-无遮挡', 'P-Unshielded']]
const only = options.find(option => option.startsWith('--only='))?.slice('--only='.length)
const selected = only === undefined ? conditions : conditions.filter(([, id]) => id === only)
assert(selected.length, 'Unknown condition selection')
const world = options.find(option => option.startsWith('--world='))?.slice('--world='.length) ?? 'world-cross-3'
assert(['world-cross-3', 'world-cross-3-hard'].includes(world), 'Unknown Cross-3 world')
const config = JSON.parse(await readFile(new URL('../configs/' + world + '.json', import.meta.url), 'utf8'))
const profileFlag = '--panorama='
const panoramaProfile = options.find(option => option.startsWith(profileFlag))?.slice(profileFlag.length) ??
  (world === 'world-cross-3-hard' ? 'readability' : 'baseline')
assert(['baseline', 'readability'].includes(panoramaProfile), 'Unknown panorama profile')
const seeds = config.pairedOffsetPresets.map(preset => preset.name)
const seedFilter = options.find(option => option.startsWith('--seed='))?.slice('--seed='.length)
const selectedSeeds = seedFilter === undefined ? seeds : seeds.filter(seed => seed === seedFilter)
assert(selectedSeeds.length, 'Unknown seed selection')
const key = offline ? '' : execFileSync('python3', ['-c', `
import sys, tomllib
from urllib.parse import urlsplit
with open(sys.argv[1], 'rb') as stream:
    provider = tomllib.load(stream)['model_providers']['OpenAI']
url = urlsplit(provider['base_url'])
assert (url.scheme, url.hostname, url.port) == ('https', 'home.conc.tech', 9999)
assert provider['wire_api'] == 'responses'
secret = provider['experimental_bearer_token'].strip()
assert secret and '\\r' not in secret and '\\n' not in secret
sys.stdout.write(secret)
`, credentialPath], { encoding: 'utf8', stdio: ['ignore', 'pipe', 'pipe'] })

async function save(path, value) {
  await writeFile(path + '.partial', JSON.stringify(value, null, 2) + '\n', { mode: 0o600 })
  await rename(path + '.partial', path)
}

async function load(path) {
  try { return JSON.parse(await readFile(path, 'utf8')) }
  catch (error) { if (error.code !== 'ENOENT') throw error; return null }
}

function parseResponse(body, contentType) {
  let result
  if (contentType?.includes('text/event-stream') || /^\s*(?:event:|data:|:)/.test(body)) {
    for (const record of body.split(/\r?\n\r?\n/)) {
      const data = record.split(/\r?\n/).filter(line => line.startsWith('data:')).map(line => line.slice(5).trim()).join('\n')
      if (!data || data === '[DONE]') continue
      const event = JSON.parse(data)
      if (event.type === 'response.completed') result = event.response
      if (['error', 'response.failed', 'response.incomplete'].includes(event.type)) {
        throw new Error(event.code ?? event.response?.error?.code ?? event.error?.code ?? event.error?.type ?? event.type)
      }
    }
  } else result = JSON.parse(body)
  assert(result?.id && result.status === 'completed', 'response_not_completed')
  const dated = typeof result.model === 'string' && result.model.startsWith(model + '-')
    && /^\d{4}-\d{2}-\d{2}$/.test(result.model.slice(model.length + 1))
  assert(result.model === model || dated, 'response_model_mismatch')
  const content = result.output.flatMap(item => item.type === 'message' && item.role === 'assistant' ? item.content : [])
  const message = content.filter(part => part.type === 'output_text').map(part => part.text).join('')
  return { message, responseId: result.id, model: result.model, usage: result.usage ?? null }
}

function parseAction(message) {
  const action = JSON.parse(message)
  if (action?.type === 'WAIT' && Object.keys(action).length === 2 &&
    Number.isSafeInteger(action.durationMs) && action.durationMs > 0 && action.durationMs % 100 === 0) return action
  if (action?.type === 'GO_TO' && Object.keys(action).length === 2 && ['R1', 'R2', 'R3'].includes(action.targetRoomId)) return action
  throw new Error('invalid_action')
}

async function readWireBody(response, contentType) {
  if (!contentType?.includes('text/event-stream') || !response.body) return response.text()
  const decoder = new TextDecoder()
  let body = ''
  let pending = ''
  for await (const chunk of response.body) {
    const text = decoder.decode(chunk, { stream: true })
    body += text
    pending += text
    const records = pending.split(/\r?\n\r?\n/)
    pending = records.pop()
    for (const record of records) {
      const data = record.split(/\r?\n/).filter(line => line.startsWith('data:')).map(line => line.slice(5).trim()).join('\n')
      if (!/"(?:response\.completed|response\.failed|response\.incomplete|error)"/.test(data)) continue
      try {
        if (['response.completed', 'response.failed', 'response.incomplete', 'error'].includes(JSON.parse(data).type)) return body
      } catch (failure) {
        if (!(failure instanceof SyntaxError)) throw failure
      }
    }
  }
  return body + decoder.decode()
}

async function call(request, attempts, checkpoint, limit) {
  for (const backoff of retrySchedule.slice(0, limit)) {
    if (backoff) await sleep(backoff)
    if (shouldPause()) return { error: 'dispatch_paused' }
    const start = performance.now()
    let status, contentType, body = '', error, decoded, transient, retryAfter
    try {
      const response = await fetch(base + '/v1/responses', {
        method: 'POST', headers: { 'Content-Type': 'application/json', Authorization: 'Bearer ' + key },
        redirect: 'error', signal: AbortSignal.timeout(240000), body: JSON.stringify(request),
      })
      status = response.status
      contentType = response.headers.get('content-type')
      retryAfter = Number(response.headers.get('retry-after'))
      body = (await readWireBody(response, contentType)).replaceAll(key, '[REDACTED]')
      transient = [429, 502, 503, 504].includes(status)
      if (!response.ok) {
        error = 'http_' + status
        if ([400, 402, 429].includes(status) && /"(?:code|type)"\s*:\s*"(?:credit_balance_exhausted|insufficient_quota)"/.test(body)) {
          error = 'insufficient_quota'
        }
      }
      else {
        transient = !body.includes('response.completed') &&
          /upstream_stream_read_error|temporarily unavailable/i.test(body)
        try { decoded = parseResponse(body, contentType) }
        catch (failure) {
          const malformedStream = failure instanceof SyntaxError && contentType?.includes('text/event-stream')
          if (malformedStream || failure.message === 'gateway_concurrency_limit') transient = true
          error = malformedStream ? 'malformed_sse' : failure.message
        }
      }
    } catch (failure) {
      error = failure.name === 'TimeoutError' ? 'request_timeout' : 'connection_error'
      transient = true
    }
    attempts.push({ status, contentType, elapsedMs: Math.round(performance.now() - start), error, body, decoded })
    await checkpoint()
    if (decoded || !transient) return attempts.at(-1)
    if (shouldPause()) return { error: 'dispatch_paused' }
    console.log('    retryable API failure', error, status ?? '')
    if (retryAfter > backoff / 1000 && backoff < 45000) await sleep(Math.min(45000, retryAfter * 1000))
  }
  return attempts.at(-1)
}

async function archiveInput(request, expectedWidth) {
  const content = []
  let imageCount = 0
  for (const part of request.input[0].content) {
    if (part.type !== 'input_image') { content.push(part); continue }
    const bytes = Buffer.from(part.image_url.split(',')[1], 'base64')
    assert.equal(bytes.readUInt32BE(16), expectedWidth, 'Unexpected image width in API request')
    assert.equal(bytes.readUInt32BE(20), expectedWidth * 9 / 16, 'Unexpected image height in API request')
    const name = createHash('sha256').update(bytes).digest('hex') + '.png'
    await writeFile(resolve(root, 'frames', name), bytes)
    content.push({ ...part, image_url: '../frames/' + name })
    imageCount++
  }
  assert(imageCount <= 50)
  return { imageCount, request: { ...request, input: [{ role: 'user', content }] } }
}

function optimizeImages(request) {
  if (!pngOptimizer) return request
  const parts = request.input[0].content
  const images = parts.filter(part => part.type === 'input_image')
  if (!images.length) return request
  const optimized = JSON.parse(execFileSync(pngOptimizer, {
    input: JSON.stringify(images.map(part => part.image_url)), encoding: 'utf8', maxBuffer: 96 * 1024 * 1024,
  }))
  assert.equal(optimized.length, images.length)
  let index = 0
  const content = parts.map(part => part.type === 'input_image' ? { ...part, image_url: optimized[index++] } : part)
  return { ...request, input: [{ ...request.input[0], content }] }
}

const source = new URL('../exports/Cross-3-Validation/index.html', import.meta.url)
const fingerprint = createHash('sha256').update(await readFile(source)).digest('hex')
const manifest = { world, model, base, offline, observationIntervalMs: 500,
  maxImagesPerRequest: 50, conditions: conditions.map(([condition]) => condition), seeds, fingerprint,
  ...(panoramaProfile !== 'baseline' && { panoramaProfile, panoramaResolution: [1280, 720] }) }
await mkdir(resolve(root, 'frames'), { recursive: true })
const existing = await load(resolve(root, 'experiment.json'))
if (existing) assert.deepEqual(existing, manifest)
else await save(resolve(root, 'experiment.json'), manifest)
const browser = await chromium.launch({ executablePath,
  args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'] })

async function trial(page, condition, id, seed) {
  const dir = resolve(root, id + '-' + seed)
  await mkdir(dir, { recursive: true })
  const resultPath = resolve(dir, 'result.json')
  const prior = await load(resultPath)
  if (prior && (prior.outcome !== 'API_ERROR' || !retryProvider)) return prior
  await page.evaluate(({ seed, condition, panoramaProfile }) => {
    window.cross3Run = window.cross3Review.apiSession(seed, condition, panoramaProfile)
  }, { seed, condition, panoramaProfile })
  const expectedWidth = id === 'P-Unshielded' && panoramaProfile === 'readability' ? 1280 : 640
  const apply = action => page.evaluate(action => window.cross3Run.apply(action), action)
  let state = await page.evaluate(() => window.cross3Run.state())
  const turns = []
  let errorKind
  let error
  while (!state.result) {
    const turnFile = 'turn-' + String(turns.length + 1).padStart(3, '0') + '.json'
    const path = resolve(dir, turnFile)
    let turn = await load(path)
    const recorded = turn?.attempts.at(-1)
    if (recorded?.status === 200 && !recorded.decoded && recorded.error === 'unparseable_response' &&
        recorded.body.includes('response.completed')) {
      try {
        recorded.decoded = parseResponse(recorded.body, recorded.contentType)
        delete recorded.error
        await save(path, turn)
      } catch (failure) {
        if (!(failure instanceof SyntaxError)) throw failure
      }
    }
    if (!turn || (!turn.action && !turn.attempts.at(-1)?.decoded && retryProvider)) {
      const request = { ...await page.evaluate(() => window.cross3Run.request()), model }
      if (!turn) turn = { timeMs: state.timeMs, location: state.location, ...await archiveInput(request, expectedWidth), attempts: [] }
      const encoded = optimizeImages(request)
      const outgoing = nonStreaming ? { ...encoded, stream: false } : encoded
      if (outgoing !== request) turn.optimizedTransport = await archiveInput(outgoing, expectedWidth)
      const checkpoint = () => save(path, turn)
      await checkpoint()
      console.log(id, seed, 'turn', turns.length + 1, 't=', state.timeMs, 'images=', turn.imageCount)
      const response = offline
        ? { decoded: { message: '{"type":"WAIT","durationMs":65000}' }, elapsedMs: 0 }
        : await call(outgoing, turn.attempts, checkpoint, turnFile === lastRetryTurn ? 1 : maxRequestAttempts)
      if (response?.error === 'dispatch_paused') {
        errorKind = 'API_ERROR'; error = response.error; break
      }
      if (offline) turn.attempts.push(response)
    }
    const last = turn.attempts.at(-1)
    turns.push(turn)
    if (!last?.decoded) { errorKind = 'API_ERROR'; error = last?.error ?? 'interrupted_request'; break }
    try {
      const action = turn.action ?? parseAction(last.decoded.message)
      state = await apply(action)
      turn.action = action
      await save(path, turn)
    } catch (failure) {
      errorKind = 'INVALID_ACTION'
      error = failure.message
      break
    }
  }
  const result = { condition, seed, outcome: state.result ?? errorKind, ...(error && { error }),
    simulationMs: state.timeMs, apiMs: turns.flatMap(turn => turn.attempts).reduce((ms, attempt) => ms + attempt.elapsedMs, 0),
    apiAttempts: turns.reduce((sum, turn) => sum + turn.attempts.length, 0), turns: turns.length,
    maxImages: Math.max(0, ...turns.map(turn => turn.imageCount)), visited: state.visited, judgments: state.audits }
  Object.assign(result, crossTrialMetrics(result))
  await save(resultPath, result)
  console.log(id, seed, JSON.stringify(result))
  return result
}

try {
  const results = await Promise.allSettled(selected.map(async ([condition, id]) => {
    const page = await browser.newPage({ offline: true, viewport: { width: 1440, height: 1000 } })
    await page.goto(pathToFileURL(fileURLToPath(source)).href)
    await page.waitForFunction(() => Boolean(window.cross3Review?.apiSession))
    const group = []
    for (const seed of selectedSeeds) group.push(await trial(page, condition, id, seed))
    await page.close()
    return group
  }))
  const rows = results.flatMap(result => result.status === 'fulfilled' ? result.value : [])
  if (seedFilter === undefined) {
    const suffix = only === undefined ? '' : '-' + only
    await save(resolve(root, 'results' + suffix + '.json'), rows)
    await save(resolve(root, 'report' + suffix + '.json'), crossReport(rows))
  }
  for (const result of results) if (result.status === 'rejected') console.error(result.reason.message)
  if (rows.length !== selected.length * selectedSeeds.length) process.exitCode = 1
} finally {
  await browser.close()
}
