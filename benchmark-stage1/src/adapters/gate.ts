import { Simulator, type RenderSnapshot, type Result } from '../../../temporal-gate/src/core/simulator'
import { computeGateState, type Condition, type GateConfig } from '../../../temporal-gate/src/core/world'
import type { EpisodeEvent, LegacyAdapter, Outcome, Sensor } from '../contracts'

type DebugSnapshot = Extract<RenderSnapshot, { mode: 'debug' }>

function sighting({ phaseName, openRatio }: Pick<ReturnType<typeof computeGateState>, 'phaseName' | 'openRatio'>) {
  return { phaseName, openPercent: Math.round(openRatio * 20) * 5 }
}

function resultOf(result: Result | null): Outcome {
  switch (result) {
    case 'COLLISION': return 'collision'
    case 'SUCCESS': return 'success'
    case 'TIMEOUT': return 'timeout'
    case null: return 'running'
  }
}

function gateEvent(before: DebugSnapshot, after: DebugSnapshot): EpisodeEvent[] {
  const events: EpisodeEvent[] = []
  if (!before.gateAudit && after.gateAudit) {
    events.push({ tick: after.gateAudit.timeMs, kind: 'milestone', name: 'gate_audit' })
  }
  if (after.result) {
    const kind = after.result === 'COLLISION' ? 'physical_failure' :
      after.result === 'SUCCESS' ? 'success' : 'timeout'
    events.push({ tick: after.timeMs, kind, name: resultOf(after.result) })
  }
  return events
}

export function openGate(id: string, config: GateConfig, condition: Condition, sensor: Sensor): LegacyAdapter {
  const sim = new Simulator(id, config, condition)
  sim.start()
  return {
    accepts: action => action !== 'depart' || sim.canDepart,
    advance(action, duration, stopTick) {
      const before = sim.snapshot('debug')
      const samples = action === 'wait' ? sim.wait(duration) : []
      if (action === 'depart') {
        if (!sim.depart()) throw new Error('Departure changed after checking legality')
        sim.advanceBy(stopTick - sim.timeMs)
      }
      const after = sim.snapshot('debug')
      const observations = sensor === 'partial' ? samples : samples.map(sample => ({
        ...sample, gate: sighting(computeGateState(sample.timeMs, config)),
      }))
      return { tick: sim.timeMs, outcome: resultOf(after.result), events: gateEvent(before, after),
        samples: observations }
    },
    read() {
      const observation = sim.observe()
      const scene = sim.snapshot('limited')
      if (sensor === 'full') {
        const truth = sim.snapshot('debug')
        scene.gateRenderState = truth.gateRenderState
        scene.openRatio = truth.openRatio
        if (truth.openRatio !== undefined && truth.gateRenderState !== 'HIDDEN') {
          observation.gate = sighting({ phaseName: truth.gateRenderState, openRatio: truth.openRatio })
        }
      }
      return { observation, view: { kind: 'gate', camera: sensor === 'full' ? 'panorama' : 'fixed', scene } }
    },
    inspect: () => sim.snapshot('debug'),
    // Time advances only by journaled WAIT or by DEPART transit. Neither path
    // leaves an unjournaled passive wait for researcherLog to append.
    readLegacyTrace: () => ({ public: sim.agentLog(), researcher: sim.researcherLog() }),
  }
}
