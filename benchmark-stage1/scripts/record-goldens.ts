import { readFileSync, writeFileSync } from 'node:fs'
import { createHash } from 'node:crypto'
import { gateCases, patrolCases } from '../fixtures/cases'
import { nativeGate, nativePatrol } from '../fixtures/native'

// Record only from direct legacy entry points. The shared runner and compiler
// are deliberately absent here so adapter regressions cannot bless themselves.
const gate = gateCases.map(fixture => {
  const { sim, step } = nativeGate(fixture)
  const initial = sim.observe()
  const steps = []
  for (const action of fixture.actions) {
    if (sim.observe().result !== null) break
    steps.push({ ...step(action), check: sim.observe(), render: sim.snapshot('limited') })
  }
  return { id: fixture.id, initial, steps, legacyTrace: { public: sim.agentLog(), researcher: sim.researcherLog() } }
})

const patrol = patrolCases.map(fixture => {
  const native = nativePatrol(fixture)
  const initial = native.read()
  const actions = [], steps = [], states = [native.state]
  for (const action of fixture.actions) {
    if (native.state.outcome !== 'running') break
    native.step(action)
    actions.push(action.id.toUpperCase())
    states.push(native.state)
    steps.push({ check: native.read(), state: native.state })
  }
  return { id: fixture.id, initial, steps, legacyTrace: { actions, states } }
})

const sources = [
  '../../temporal-gate/src/core/clock.ts',
  '../../temporal-gate/src/core/simulator.ts',
  '../../temporal-gate/src/core/world.ts',
  '../../temporal-gate/src/core/route.ts',
  ...['a', 'b', 'c', 'm1', 'm2'].map(id => `../../temporal-gate/configs/world-${id}.json`),
  '../../MultiRobotStealthArena/src/discrete/environment.ts',
  '../../MultiRobotStealthArena/src/discrete/protocol.ts',
  '../../MultiRobotStealthArena/src/discrete/blind/environment.ts',
  '../../MultiRobotStealthArena/src/discrete/blind/public.ts',
]
for (const [kind, traces] of Object.entries({ gate, patrol })) {
  const recorded = {
    version: 1,
    sources: Object.fromEntries(sources.map(path => [path, createHash('sha256')
      .update(readFileSync(new URL(path, import.meta.url))).digest('hex')])),
    traces,
  }
  writeFileSync(new URL(`../evidence/${kind}.golden.json`, import.meta.url), JSON.stringify(recorded, null, 2) + '\n')
  console.log(`Recorded ${traces.length} direct legacy ${kind} traces`)
}
