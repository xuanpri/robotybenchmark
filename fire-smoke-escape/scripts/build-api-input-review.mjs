import assert from 'node:assert/strict'
import { createHash } from 'node:crypto'
import { mkdir, readFile, writeFile } from 'node:fs/promises'
import { resolve } from 'node:path'
import { fileURLToPath } from 'node:url'
import { build } from 'vite'

const frameDir = process.argv[2]
if (!frameDir) throw new Error('Usage: node scripts/build-api-input-review.mjs <frames directory> [--fire2 | --fire3 | --fire4 | --fire5]')
const fire2 = process.argv.includes('--fire2')
const fire3 = process.argv.includes('--fire3')
const fire4 = process.argv.includes('--fire4')
const fire5 = process.argv.includes('--fire5')
assert([fire2, fire3, fire4, fire5].filter(Boolean).length <= 1, 'Select one review layout')
const paired = fire4 || fire5
const visualOnly = fire2 || fire3 || paired

const root = fileURLToPath(new URL('../', import.meta.url))
async function load(file) {
  const result = await build({
    root, configFile: false, logLevel: 'error', build: {
      write: false, lib: { entry: resolve(root, file), formats: ['es'] },
    },
  })
  const entry = [result].flat().flatMap(output => output.output).find(asset => asset.type === 'chunk' && asset.isEntry)
  assert(entry)
  return import('data:text/javascript;base64,' + Buffer.from(entry.code).toString('base64'))
}

const [{ createExpanded, createFire2, createFire3, createFire4, createFire5, auditScenario }, protocol] = await Promise.all([
  load('src/scenario.ts'), load('src/experiment.ts'),
])
const { experimentInput, experimentConditions, experimentModel, experimentApiBase, trialsPerCondition, runExperimentEpisode } = protocol
const createPair = fire5 ? createFire5 : createFire4
const world = paired ? createPair('A') : fire3 ? createFire3() : fire2 ? createFire2() : createExpanded()
const conditions = Object.entries(experimentConditions).filter(([, entry]) => !visualOnly || (entry.camera && !entry.rules))
const review = resolve(root, 'evidence', visualOnly ? `${world.layout.id}-api-input-review` : 'api-input-review')
const timeline = paired ? null : JSON.parse(await readFile(resolve(frameDir, 'expanded-timeline.json'), 'utf8'))
if (timeline) assert.equal(timeline.layout, world.layout.name)
await mkdir(resolve(review, 'frames'), { recursive: true })

const demoTurns = paired ? [0] : fire3 ? [0, 1, 3] : fire2 ? [0, 2, 3] : [0, 3]
const variants = {}
const worlds = paired ? { A: world, B: createPair('B') } : { default: world }
for (const [side, world] of Object.entries(worlds)) {
  const { oracle } = auditScenario(world)
  const frames = []
  const cases = {}
  for (const step of demoTurns) {
    const history = oracle.actions.slice(0, step)
    const suffix = side.toLowerCase()
    const paths = fire5 ? [`00-first-person-${suffix}.png`, '00-overview.png']
      : fire4 ? ['00-first-person.png', `00-overview-${suffix}.png`] : timeline.frames[step].paths
    if (timeline) {
      assert.equal(timeline.frames[step].reading.step, step)
      assert.deepEqual(history, timeline.frames.slice(1, step + 1).map(frame => frame.action))
    }
    for (const [index, camera] of ['first-person', 'smoke-overview'].entries()) {
      const bytes = await readFile(resolve(frameDir, paths[index]))
      assert.equal(bytes.subarray(1, 4).toString(), 'PNG')
      const [width, height] = camera === 'first-person' ? [1088, 694] : [1120, 745]
      assert.equal(bytes.readUInt32BE(16), width)
      assert.equal(bytes.readUInt32BE(20), height)
      const path = paired ? `frames/${paths[index]}` : `frames/${String(step).padStart(2, '0')}-${camera}.png`
      await writeFile(resolve(review, path), bytes)
      frames.push({ step, camera, path, width, height, sha256: createHash('sha256').update(bytes).digest('hex') })
    }

    for (const [id, condition] of conditions) {
      const path = frames.find(frame => frame.step === step && frame.camera === condition.camera)?.path
      const input = experimentInput(world, id, history, path)
      const parts = input.messages[1].content
      const text = JSON.parse(parts[0].text)
      assert.equal(parts.filter(part => part.type === 'image_url').length, condition.camera ? 1 : 0)
      assert.deepEqual(Object.keys(text), condition.rules ? ['step', 'action_history', 'complete_rules'] : ['step', 'action_history'])
      assert.deepEqual(text.action_history, history)
      const group = cases[id] ??= { ...condition, examples: {} }
      group.examples[step] = input
    }
  }

  for (const [id, condition] of conditions) {
    let turn = 0
    let captures = 0
    const result = await runExperimentEpisode(world, id, (state, camera) => {
      assert.equal(state.step, turn)
      assert.equal(camera, condition.camera)
      captures++
      return 'data:image/png;base64,AA=='
    }, async input => {
      const { step } = JSON.parse(input.messages[1].content[0].text)
      assert.equal(step, turn)
      await Promise.resolve()
      return JSON.stringify({ action: oracle.actions[turn++] })
    })
    assert.equal(result.state.outcome, 'escaped')
    assert.equal(result.state.step, turn)
    assert.equal(captures, condition.camera ? turn : 0)
  }
  variants[side] = { cases, frames }
}

if (fire4) {
  assert.equal(variants.A.frames[0].sha256, variants.B.frames[0].sha256)
  assert.notEqual(variants.A.frames[1].sha256, variants.B.frames[1].sha256)
}
if (fire5) {
  assert.notEqual(variants.A.frames[0].sha256, variants.B.frames[0].sha256)
  assert.equal(variants.A.frames[1].sha256, variants.B.frames[1].sha256)
}

const manifest = {
  status: 'INPUT_PREVIEW',
  model: experimentModel, apiBase: experimentApiBase, layout: world.layout.name, requestsSent: 0,
  ...(visualOnly ? { scenarioId: world.layout.id } : {}),
  trialsPerCondition, totalEpisodes: trialsPerCondition * conditions.length,
  maxActionsPerEpisode: world.maxSteps, demoTurns,
  ...(fire5 ? { variants, hazardOrder: ['A', 'B', 'A'] }
    : fire4 ? { variants, ignitionOrder: ['A', 'B', 'A'] } : variants.default),
  imageEncoding: 'For live requests, encode the exact PNG bytes at each listed path as a data:image/png;base64 URI.',
}
await writeFile(resolve(review, 'input-manifest.json'), JSON.stringify(manifest, null, 2) + '\n')
const template = await readFile(new URL('api-input-review.html', import.meta.url), 'utf8')
await writeFile(resolve(review, 'index.html'), template.replace('/* INPUT_MANIFEST */', () =>
  JSON.stringify(manifest).replace(/</g, '\\u003c')))
console.log(`Generated ${conditions.length} verified input conditions at ${demoTurns.length} preview steps. Model API requests: 0.`)
