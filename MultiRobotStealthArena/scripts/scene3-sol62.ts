import { execFileSync } from 'node:child_process'
import { createHash } from 'node:crypto'
import { existsSync, mkdirSync, readFileSync, renameSync, writeFileSync } from 'node:fs'
import { join, resolve } from 'node:path'
import { actions } from '../src/sim/config'
import { LearningWorld, parseChoice, settings, type PublicTurn } from '../src/learning/protocol'
import { scene3 } from '../src/study/scene-variants'
import type { AttemptFilm, Replay } from '../src/video/replay'

const base = 'https://home.conc.tech:9999'
const model = 'gpt-6.2-sol'
const [credentialPath, outputPath] = process.argv.slice(2)
if (!credentialPath || !outputPath) throw Error('Usage: scene3-sol62.ts <host credential TOML> <output dir>')
const root = resolve(outputPath)
const key = execFileSync('python3', ['-c', `
import sys, tomllib
from urllib.parse import urlsplit
with open(sys.argv[1], 'rb') as stream:
    provider = tomllib.load(stream)['model_providers']['OpenAI']
url = urlsplit(provider['base_url'])
assert (url.scheme, url.hostname, url.port) == ('https', 'home.conc.tech', 9999)
assert provider['wire_api'] == 'responses'
token = provider['experimental_bearer_token'].strip()
assert token and '\\r' not in token and '\\n' not in token
sys.stdout.write(token)
`, credentialPath], { encoding: 'utf8', stdio: ['ignore', 'pipe', 'pipe'] })

const source = 'results/scene-variants'
const conditions = ['image-overhead', 'image-first-person'] as const
type Condition = typeof conditions[number]
const config = scene3()
const legal = settings({ durations: [.2, .5, 1] })

function read(path: string) { return JSON.parse(readFileSync(path, 'utf8')) }
function save(path: string, value: unknown) {
  writeFileSync(path + '.tmp', JSON.stringify(value, null, 2) + '\n', { mode: 0o600 })
  renameSync(path + '.tmp', path)
}

function decode(body: string, contentType: string) {
  let response
  if (contentType.includes('text/event-stream') || /^\s*(event:|data:|:)/.test(body)) {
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
  if (response.model !== model && !/^gpt-6\.2-sol-\d{4}-\d{2}-\d{2}$/.test(response.model)) throw Error('response_model_mismatch')
  const content = response.output.flatMap((item: { type: string; role: string; content: unknown[] }) =>
    item.type === 'message' && item.role === 'assistant' ? item.content : [])
  const message = content.filter((part: { type: string }) => part.type === 'output_text').map((part: { text: string }) => part.text).join('')
  return { message, usage: response.usage, responseId: response.id, model: response.model }
}

async function run(condition: Condition, repeat: number) {
  const reference = join(source, `scene-3-${condition}-run-001`)
  if (JSON.stringify(read(join(reference, 'input-config.json')).config) !== JSON.stringify(config)) throw Error('historical_config_mismatch')
  const messages = read(join(reference, 'wire', 'act-1-0.json')).body.messages
  const system: string = messages[0].content
  const dir = join(root, `${condition}-run-${String(repeat).padStart(3, '0')}`)
  mkdirSync(join(dir, 'wire'), { recursive: true })
  const world = new LearningWorld()
  world.reset(1, config)
  const film: AttemptFilm = {
    id: `scene-3-gpt-6.2-sol-${condition}-${repeat}`,
    stage: `Scene 3 / ${condition} / run ${repeat}`,
    attempt: 1, seed: 1, config, hp: 100, after: 100,
    result: 'active', frames: [world.sample()], decisions: [],
  }
  const turns: PublicTurn[] = []
  const receipts = []
  let error: string | undefined
  let formatError = false
  while (world.observe().outcome === 'active') {
    const index = turns.length + 1
    const imageName = `decision-${index}.png`
    const imagePath = join(dir, imageName)
    const before = world.sample().full
    if (!existsSync(imagePath)) {
      const input = join(dir, `decision-${index}.render-input.json`)
      save(input, { frame: before, room: config.room, screenshotOptions: { cones: true, omniscient: true, firstPerson: condition === 'image-first-person' } })
      if (index === 1) writeFileSync(imagePath, readFileSync(join(reference, 'decision-1.png')), { flag: 'wx' })
      else execFileSync(process.execPath, ['scripts/decision-screenshot.cjs', input, imagePath])
    }
    const payload = {
      objective: 'Reach the green exit without touching a patrol or entering a red vision region.',
      remaining: { actions: turns.length < 60 ? 60 - turns.length : 'unlimited', simulation_time: config.maxTime - before.time },
      legal_actions: actions, durations: legal.durations,
      action_history: turns.map(({ choice, feedback }) => ({ action: choice!.action, duration: choice!.duration, reason: choice!.reason, feedback })),
    }
    const image = readFileSync(imagePath)
    const sha256 = createHash('sha256').update(image).digest('hex')
    const request = (image_url: string) => ({ model, instructions: system, store: false, input: [{ role: 'user', content: [
      { type: 'input_text', text: JSON.stringify(payload) }, { type: 'input_image', image_url, detail: 'auto' },
    ] }] })
    const archived = request('../' + imageName)
    const wirePath = join(dir, 'wire', `act-${index}.json`)
    let receipt
    if (existsSync(wirePath)) {
      receipt = read(wirePath)
      if (JSON.stringify(receipt.request) !== JSON.stringify(archived) || receipt.imageSha256 !== sha256) throw Error('receipt_mismatch')
    } else {
      receipt = { request: archived, imageSha256: sha256, startedAt: new Date().toISOString(), state: 'in_flight' }
      writeFileSync(wirePath, JSON.stringify(receipt), { flag: 'wx', mode: 0o600 })
      const start = performance.now()
      try {
        const reply = await fetch(base + '/v1/responses', {
          method: 'POST', redirect: 'error', signal: AbortSignal.timeout(240_000),
          headers: { 'Content-Type': 'application/json', Authorization: 'Bearer ' + key },
          body: JSON.stringify(request('data:image/png;base64,' + image.toString('base64'))),
        })
        receipt.status = reply.status
        receipt.contentType = reply.headers.get('content-type') ?? ''
        receipt.body = (await reply.text()).replaceAll(key, '[REDACTED]')
        if (!reply.ok) throw Error('http_' + reply.status)
        receipt.response = decode(receipt.body, receipt.contentType)
      } catch (failure) {
        receipt.error = (failure as Error).message
      }
      receipt.latency = (performance.now() - start) / 1000
      receipt.state = 'finished'
      save(wirePath, receipt)
    }
    receipts.push(receipt)
    if (!receipt.response) { error = receipt.error ?? 'unknown_inflight'; break }
    let choice
    try { choice = parseChoice(receipt.response.message, legal) }
    catch { error = 'invalid_action'; formatError = true; break }
    const after = world.step(choice, () => film.frames.push(world.sample()))
    turns.push({ before, choice, after: world.sample().full, feedback: after.outcome })
    film.decisions.push({ ...choice, start: before.time, end: after.time, latency: receipt.latency })
    console.log(condition, repeat, index, choice.action, after.time, after.outcome)
  }
  film.result = error ? (formatError ? 'format_error' : 'incomplete') : world.observe().outcome
  film.after = film.result === 'escaped' ? 100 : 90
  save(join(dir, 'replay.json'), { version: 1, agent: model, maxHP: 100, attempts: [film] } satisfies Replay)
  save(join(dir, 'turns.json'), turns)
  const result = { condition, run: repeat, outcome: film.result, error, actions: turns.length, simulationSeconds: world.observe().time,
    requests: receipts.length, apiSeconds: receipts.reduce((total, receipt) => total + (receipt.latency ?? 0), 0),
    inputTokens: receipts.reduce((total, receipt) => total + (receipt.response?.usage?.input_tokens ?? 0), 0),
    outputTokens: receipts.reduce((total, receipt) => total + (receipt.response?.usage?.output_tokens ?? 0), 0) }
  save(join(dir, 'result.json'), result)
  console.log(result)
  return result
}

mkdirSync(root, { recursive: true })
save(join(root, 'manifest.json'), { base, model, scene: 3, conditions, runsPerCondition: 3, seed: 1, crossRunMemory: false, config })
const groups = await Promise.all(conditions.map(async condition => {
  const rows = []
  for (let repeat = 1; repeat <= 3; repeat++) {
    const row = await run(condition, repeat)
    rows.push(row)
    if (row.outcome === 'incomplete') break
  }
  return rows
}))
save(join(root, 'summary.json'), groups.flat())
