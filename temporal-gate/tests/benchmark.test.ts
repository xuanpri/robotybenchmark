import { describe, expect, it } from 'vitest'
import { SimulationClock } from '../src/core/clock'
import { Simulator, replay } from '../src/core/simulator'
import { computeGateState, gatePeriod, glassAt, worlds, type GateConfig } from '../src/core/world'
import { createAgent, createAgentSession } from '../src/interface/agent'
import { destination, gateDistance, positionAlongRoute, route } from '../src/rendering/layout'

const a = worlds['world-a']
const b = worlds['world-b']
function start(config: GateConfig = a) {
  const sim = new Simulator('fixture', config, 'unknown')
  sim.start()
  return sim
}

describe('integer clock and analytic dynamics', () => {
  it('guards against fractional or backwards clock changes', () => {
    const clock = new SimulationClock()
    clock.advanceTo(17)
    expect(clock.timeMs).toBe(17)
    for (const invalid of [16, -1, 17.1, Infinity, NaN]) expect(() => clock.advanceTo(invalid)).toThrow()
  })

  it('implements all half-open phases and offsets', () => {
    const boundaries = [
      [0, 'OPENING', 0], [1999, 'OPENING', .9995], [2000, 'OPEN', 1],
      [4999, 'OPEN', 1], [5000, 'CLOSING', 1], [6999, 'CLOSING', .0005],
      [7000, 'CLOSED', 0], [11999, 'CLOSED', 0], [12000, 'OPENING', 0],
    ] as const
    expect(gatePeriod(a)).toBe(12000)
    expect(gatePeriod(b)).toBe(13000)
    for (const [time, phaseName, openRatio] of boundaries) {
      expect(computeGateState(time, a)).toEqual({ phaseName, openRatio, phaseMs: time % 12000 })
    }
    expect(computeGateState(0, b)).toEqual({ phaseName: 'OPENING', openRatio: 0, phaseMs: 0 })
    expect(computeGateState(0, { ...a, gatePhaseOffsetMs: -1 }).phaseMs).toBe(11999)
    expect([0, 2499, 2500, 4999, 5000].map(t => glassAt(t, a))).toEqual([true, true, false, false, true])
    expect([0, 3499, 3500, 5999, 6000, 9499, 9500, 11999, 12000].map(t => glassAt(t, b)))
      .toEqual([false, false, true, true, false, false, true, true, false])
  })

  it('exposes each World A gate transition through a clear shield within its observation budget', () => {
    const config = a
    const seen = new Set<string>()
    for (let t = 1; t < config.deadlineMs; t++) {
      const previous = computeGateState(t - 1, config).phaseName
      const current = computeGateState(t, config).phaseName
      if (glassAt(t, config) && glassAt(t - 1, config) && previous !== current) seen.add(current)
    }
    expect([...seen].sort()).toEqual(['CLOSED', 'CLOSING', 'OPEN', 'OPENING'])
  })
})

describe('event ordering and audit', () => {
  it.each([[6580, .79, 'COLLISION'], [6600, .8, 'SUCCESS'], [10400, .8, 'SUCCESS'], [10420, .79, 'COLLISION']])(
    'audits a departure at %i ms at the exact gate aperture', (depart, ratio, outcome) => {
      const sim = start()
      sim.wait(depart)
      expect(sim.depart()).toBe(true)
      expect(sim.depart()).toBe(false)
      sim.advanceBy(100000)
      expect(sim.observe().result).toBe(outcome)
      expect(sim.snapshot('debug').gateAudit).toMatchObject({ timeMs: depart + a.travelToDMs, openRatio: ratio })
      expect(sim.timeMs).toBe(depart + (outcome === 'SUCCESS' ? a.travelToEMs : a.travelToDMs))
      sim.advanceBy(1000)
      expect(sim.observe().result).toBe(outcome)
    },
  )

  it.each([[6999, 'TIMEOUT'], [7000, 'TIMEOUT'], [7001, 'COLLISION']] as const)(
    'resolves D arrival vs a deadline at %i ms', (deadlineMs, outcome) => {
      const sim = start({ ...a, deadlineMs })
      sim.depart()
      sim.advanceBy(100000)
      expect(sim.observe().result).toBe(outcome)
      expect(sim.snapshot('debug').gateAudit === null).toBe(outcome === 'TIMEOUT')
    },
  )

  it.each([[16999, 'TIMEOUT'], [17000, 'SUCCESS'], [17001, 'SUCCESS']] as const)(
    'resolves E arrival vs a deadline at %i ms', (deadlineMs, outcome) => {
      const sim = start({ ...a, deadlineMs })
      sim.advanceBy(7000)
      sim.depart()
      sim.advanceBy(100000)
      expect(sim.observe().result).toBe(outcome)
      expect(sim.timeMs).toBe(Math.min(deadlineMs, 17000))
    },
  )
})

describe('render and agent boundaries', () => {
  it('makes idle opaque and drops real gate data even from idle debug', () => {
    const sa = new Simulator('a', a, 'unknown')
    const sb = new Simulator('b', b, 'unknown')
    sa.advanceBy(333)
    expect(sa.observe().gate).toEqual(sb.observe().gate)
    expect(sb.snapshot('limited')).toMatchObject({ timeMs: 0, glass: 'OPAQUE', gateRenderState: 'HIDDEN' })
    expect(sa.snapshot('debug')).not.toHaveProperty('phaseMs')
    expect(sa.snapshot('limited')).toMatchObject({ timeMs: 0, glass: 'OPAQUE', gateRenderState: 'HIDDEN' })
    expect(sa.snapshot('limited')).not.toHaveProperty('openRatio')
  })

  it('redacts the gate when glazed and throughout transit, with a separate truth log', () => {
    const first = start(a)
    const second = start({ ...a, gatePhaseOffsetMs: 4000 })
    for (const sim of [first, second]) sim.advanceBy(2800)
    expect(first.snapshot('limited')).toEqual(second.snapshot('limited'))
    expect(first.snapshot('debug').openRatio).not.toBe(second.snapshot('debug').openRatio)
    for (const sim of [first, second]) {
      sim.depart()
      sim.advanceBy(6999)
      expect(sim.snapshot('limited')).toMatchObject({ gateRenderState: 'HIDDEN', glass: 'UNOBSERVED' })
      expect(sim.snapshot('limited')).not.toHaveProperty('openRatio')
      expect(sim.snapshot('limited')).not.toHaveProperty('phaseMs')
      expect(sim.observe().gate).toBe('HIDDEN')
    }
    const legal = JSON.stringify(first.agentLog())
    expect(legal).not.toMatch(/phaseMs|openRatio|gatePhaseOffsetMs|reachedDAtMs|gateAudit/)
    expect(first.researcherLog().trace.some(sample => sample.stage === 'transit' && sample.openRatio !== undefined)).toBe(true)
  })

  it('makes WAIT samples deterministic, drops hidden phase edges, and departs to termination', () => {
    const agent = createAgent(snap => JSON.stringify(snap))
    expect(agent.reset('world-a', 'unknown').rules).not.toHaveProperty('openingDurationMs')
    expect(agent.step({ type: 'OBSERVE' }).observation.timeMs).toBe(0)
    expect(() => agent.step({ type: 'WAIT', durationMs: 1.5 })).toThrow()
    const { samples } = agent.step({ type: 'WAIT', durationMs: 6001 })
    expect(samples.find(sample => sample.timeMs === 2000)?.gate).toEqual({ phaseName: 'OPEN', openPercent: 100 })
    expect(samples.find(sample => sample.timeMs === 2500)?.gate).toBe('HIDDEN')
    expect(samples.some(sample => sample.timeMs > 2500 && sample.timeMs < 5000)).toBe(false)
    expect(agent.observe().timeMs).toBe(6001)
    agent.step({ type: 'WAIT', durationMs: 999 })
    expect(agent.step({ type: 'DEPART' }).observation).toMatchObject({ result: 'SUCCESS', timeMs: 17000 })
    expect(agent.step({ type: 'DEPART' }).observation.timeMs).toBe(17000)
    expect(JSON.parse(agent.captureFrame!()).mode).toBe('limited')
    expect(agent.reset('world-b', 'known').rules).toMatchObject({ openingDurationMs: 3000, earliestDepartureMs: 3500 })
    expect(agent.observe().rules).not.toHaveProperty('gatePhaseOffsetMs')
    expect(() => agent.reset('__proto__', 'known')).toThrow()
  })

  it('gives a research session both logs without exposing their methods through AgentInterface', () => {
    const session = createAgentSession()
    const agent = session.agent
    agent.reset('world-b', 'unknown')
    agent.step({ type: 'OBSERVE' })
    expect(agent.step({ type: 'DEPART' }).observation).toMatchObject({ stage: 'observe', timeMs: 0 })
    agent.step({ type: 'WAIT', durationMs: 8000 })
    agent.step({ type: 'DEPART' })
    expect(Object.keys(agent).sort()).toEqual(['observe', 'reset', 'step'])
    expect(session.exportAgentLog().actions.map(a => a.type)).toEqual(['OBSERVE', 'WAIT', 'DEPART'])
    expect(session.exportAgentLog().rules).not.toHaveProperty('gatePhaseOffsetMs')
    expect(session.exportResearcherLog().config).toEqual(b)
    expect(session.exportResearcherLog().trace.at(-1)?.gateAudit?.openRatio).toBe(1)
  })
})

describe('deterministic replay', () => {
  it('is independent of frame sizes and exact across runs containing multiple actions', () => {
    function withFrames(steps: number[]) {
      const sim = start()
      const wait = 7000
      let delta = 0
      for (let i = 0; delta < wait; i++) {
        const step = Math.min(wait - delta, steps[i % steps.length])
        sim.advanceBy(step)
        delta += step
      }
      sim.observeAction()
      sim.depart()
      for (let i = 0; sim.stage !== 'terminal'; i++) sim.advanceBy(steps[i % steps.length])
      return sim
    }
    const fine = withFrames([16, 17])
    const coarse = withFrames([5000, 250, 12000])
    expect(coarse.researcherLog()).toEqual(fine.researcherLog())
    const saved = JSON.parse(JSON.stringify(fine.researcherLog()))
    const restored = replay(saved)
    expect(restored.researcherLog()).toEqual(saved)
    expect(restored.agentLog()).toEqual(fine.agentLog())
  })

  it('replays partial transit and timeout while waiting without duplicate WAIT actions', () => {
    const sim = start()
    sim.wait(7000)
    sim.depart()
    sim.advanceBy(3546)
    expect(replay(sim.researcherLog()).researcherLog()).toEqual(sim.researcherLog())
    const timed = start()
    timed.wait(99999)
    expect(timed.researcherLog().actions).toEqual([{ type: 'WAIT', timeMs: 0, durationMs: 99999 }])
    expect(replay(timed.researcherLog()).researcherLog()).toEqual(timed.researcherLog())
  })

  it('places D and E at the corresponding distances along the constant-speed route', () => {
    const passPoint = .7
    expect(positionAlongRoute(passPoint, passPoint).distanceTo(route.at(-1)!)).toBeLessThan(1e-9)
    expect(positionAlongRoute(1, passPoint).distanceTo(destination(passPoint))).toBeLessThan(1e-9)
    const p = positionAlongRoute(.405, passPoint)
    expect(p.distanceTo(positionAlongRoute(.406, passPoint))).toBeCloseTo(.001 * gateDistance / passPoint, 8)
  })
})
