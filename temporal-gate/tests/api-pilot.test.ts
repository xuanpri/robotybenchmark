import { describe, expect, it } from 'vitest'
import {
  auditPilotArrivals, commonPrompt, createPilotSimulator, maxTurns, maxWaitMs, modelImageLimit,
  parsePilotAction, pilotConditions, pilotTurn, pilotWorld, sampleTimes, trialsPerCondition,
} from '../src/interface/api-pilot'

import { replay } from '../src/core/simulator'
import { computeGateState, glassAt, resolveWorldConfig, worlds } from '../src/core/world'

const frame = (camera: string, time: number) => camera + ':' + time
const parts = (content: ReturnType<typeof pilotTurn>[number]['content']) => typeof content === 'string' ? [] : content

describe('World A matched-observation API inputs', () => {
  it('creates a full factorial design and never exposes the randomized phase', () => {
    expect(Object.keys(pilotConditions)).toEqual(['T-Known', 'T-Unknown', 'P-Known', 'P-Unknown', 'E-Known', 'E-Unknown'])
    expect(trialsPerCondition * Object.keys(pilotConditions).length).toBe(18)
    for (const id of Object.keys(pilotConditions) as (keyof typeof pilotConditions)[]) {
      const [system, user] = pilotTurn(id, 5367, 1, null, 0, frame)
      const group = pilotConditions[id]
      expect(system.content).toBe(commonPrompt)
      const input = JSON.stringify([system, user])
      expect(input.includes('actual motion schedule')).toBe(group.rules)
      expect(input.includes('12-second cycle')).toBe(group.rules)
      expect(input).not.toMatch(/5367|5\.367|gatePhaseOffsetMs|[^\x00-\x7F]/)
      expect(parts(user.content).filter(x => x.type === 'image_url')).toEqual(group.camera
        ? [{ type: 'image_url', image_url: { url: group.camera + ':0' } }]
        : [])
      expect(createPilotSimulator(id, 5367).researcherLog().config.gatePhaseOffsetMs).toBe(5367)
    }
  })

  it('samples visible states at 250 ms and includes both opaque boundaries exactly once', () => {
    expect(sampleTimes(null, 0)).toEqual([0])
    expect(sampleTimes(1500, 3500)).toEqual([1750, 2000, 2250, 2500])
    expect(sampleTimes(3500, 5500)).toEqual([4999, 5000, 5250, 5500])
    expect(sampleTimes(3000, 3500)).toEqual([])
    expect(sampleTimes(4500, 5000)).toEqual([4999, 5000])
    expect(sampleTimes(5000, 5500)).toEqual([5250, 5500])
    expect(1 + sampleTimes(0, (maxTurns - 1) * maxWaitMs).length).toBe(49)
    expect(1 + sampleTimes(0, (maxTurns - 1) * maxWaitMs).length).toBeLessThanOrEqual(modelImageLimit)
  })

  it('changes panorama visibility without changing the observation cadence or adding gate rules', () => {
    const baseline = pilotTurn('P-Unknown', 7349, 1, null, 0, frame)
    const alternative = pilotTurn('P-Unknown', 7349, 1, null, 0, frame, 'always-visible')
    expect(alternative[0].content).toBe(commonPrompt.replace('Gate evidence is available only while it is clear.',
      'The fixed overview shows gate D even when the observation window is opaque.'))
    expect(alternative[1]).toEqual(baseline[1])
    expect(pilotTurn('P-Unknown', 7349, 2, 1500, 3500, frame, 'always-visible'))
      .toEqual(pilotTurn('P-Unknown', 7349, 2, 1500, 3500, frame))
    expect(() => pilotTurn('E-Unknown', 7349, 1, null, 0, frame, 'always-visible')).toThrow()
  })

  it('uses identical sample times with alternation for vision and masked dynamic state for text', () => {
    const [message] = pilotTurn('E-Known', 0, 2, 1500, 3500, frame)
    const evidence = parts(message.content).slice(1)
    expect(evidence).toEqual([1750, 2000, 2250, 2500].flatMap(t => [
      { type: 'text', text: '[t = ' + (t / 1000).toFixed(3) + 's]' },
      { type: 'image_url', image_url: { url: 'first-person:' + t } },
    ]))
    expect(JSON.stringify(message)).not.toMatch(/actual motion schedule|openPercent|gatePhaseOffsetMs/)
    const [text] = pilotTurn('T-Known', 0, 2, 1500, 3500)
    expect(text.content).toContain('[t = 1.750s] Window clear; gate opening (about 90% open).')
    expect(text.content).toContain('[t = 2.500s] Window opaque; gate not visible.')
    expect(text.content).not.toContain('actual motion schedule')
    expect(pilotTurn('T-Unknown', 500, 1, null, 0)[1].content).toContain('about 25% open')
  })

  it('enforces WAIT in 100 ms multiples starting at 500 ms and bounds decisions', () => {
    expect(parsePilotAction('{"type":"WAIT","durationMs":500}')).toEqual({ type: 'WAIT', durationMs: 500 })
    expect(parsePilotAction('{"type":"WAIT","durationMs":2000}')).toEqual({ type: 'WAIT', durationMs: 2000 })
    expect(parsePilotAction('{"type":"DEPART"}')).toEqual({ type: 'DEPART' })
    for (const invalid of ['null', '{"type":"WAIT","durationMs":400}', '{"type":"WAIT","durationMs":550}',
      '{"type":"WAIT","durationMs":2100}', '{"type":"WAIT","durationMs":"500"}', '{"type":"DEPART","durationMs":500}']) {
      expect(() => parsePilotAction(invalid)).toThrow()
    }
    expect(() => pilotTurn('T-Unknown', 0, maxTurns + 1, 1500, 3500)).toThrow()
    expect(() => pilotTurn('P-Unknown', 0, 2, 0, 400, frame)).toThrow()
    expect(() => pilotTurn('P-Unknown', 0, 2, 0, 2100, frame)).toThrow()
    expect(() => pilotTurn('T-Known', 0, 2, 44000, 45000)).toThrow()
  })
})

describe('researcher-only arrival audits', () => {
  function departAt(timeMs: number, offsetMs = 0) {
    const sim = createPilotSimulator('T-Unknown', offsetMs)
    sim.advanceBy(timeMs)
    sim.depart()
    sim.advanceBy(sim.observe().remainingMs)
    return auditPilotArrivals(sim.researcherLog())
  }

  it('records the exact D and E samples and threshold margins at a pass boundary', () => {
    const { D, E } = departAt(6600)
    expect(D).toMatchObject({ actualAtMs: 13600, plannedAtMs: 13600, arrivalErrorMs: 0, trueOpenRatio: .8,
      passed: true, timingErrorMs: 0, timingMarginMs: 0, nearestPassWindow: { startMs: 13600, endMs: 17400 } })
    expect(E).toMatchObject({ actualAtMs: 16600, plannedAtMs: 16600, arrivalErrorMs: 0, trueOpenRatio: 1,
      deadlineSlackMs: 28400 })
  })

  it('records how early or late D was at a collision and no fictitious E arrival', () => {
    expect(departAt(6599)).toMatchObject({ D: { arrivalErrorMs: 0, timingErrorMs: -1, passed: false }, E: null })
    expect(departAt(10401)).toMatchObject({ D: { timingErrorMs: 1, passed: false }, E: null })
    // A randomized starting phase translates the actual valid interval.
    expect(departAt(6500, 100)).toMatchObject({ D: { actualAtMs: 13500, timingErrorMs: 0, trueOpenRatio: .8 } })
    expect(departAt(38000)).toEqual({ D: null, E: null })
  })
})


describe('World B paired trials', () => {
  it.each([
    { round: 1, offset: 9812, first: 10888, last: 11788, departure: 11300 },
    { round: 2, offset: 12145, first: 8555, last: 9455, departure: 9000 },
    { round: 3, offset: 8134, first: 12566, last: 13466, departure: 13000 },
  ])('verifies the entire departure window and deterministic outcomes for trial $round', ({ round, offset, first, last, departure }) => {
    const cfg = resolveWorldConfig('world-b-' + round)
    expect(pilotWorld('world-b').fixedPhaseOffsetsMs?.[round - 1]).toBe(offset)
    expect(cfg.gatePhaseOffsetMs).toBe(offset)
    const min = cfg.earliestDepartureMs!
    const latest = cfg.deadlineMs - cfg.travelToEMs
    const allowed = []
    for (let t = min; t <= latest; t++) {
      if (computeGateState(t + cfg.travelToDMs, cfg).openRatio >= cfg.passThreshold) allowed.push(t)
    }
    expect(allowed).toEqual(Array.from({ length: last - first + 1 }, (_, i) => first + i))
    const seen = (start: number, end: number) => Array.from({ length: end - start }, (_, i) => start + i)
      .filter(t => glassAt(t, cfg)).map(t => computeGateState(t, cfg).openRatio)
    expect(seen(3500, 6000).some((value, i, values) => i > 0 && value !== values[i - 1])).toBe(true)
    expect(seen(9500, 12000).every(value => value === 0)).toBe(true)

    const locked = createPilotSimulator('T-Known', offset, 'world-b')
    expect(locked.depart()).toBe(false)
    locked.advanceBy(3499)
    expect(locked.depart()).toBe(false)
    locked.advanceBy(1)
    expect(locked.canDepart).toBe(true)

    for (const t of [first - 1, first, departure, last, last + 1, cfg.deadlineMs - 1]) {
      const sim = createPilotSimulator('T-Known', offset, 'world-b')
      sim.wait(t)
      expect(sim.depart()).toBe(true)
      sim.advanceBy(sim.observe().remainingMs)
      const log = sim.researcherLog()
      expect(replay(log).researcherLog()).toEqual(log)
      const success = t >= first && t <= last
      expect(log.result).toBe(success ? 'SUCCESS' : t > latest ? 'TIMEOUT' : 'COLLISION')
      if (success) {
        expect(auditPilotArrivals(log)).toMatchObject({
          D: { actualAtMs: t + 8000, arrivalErrorMs: 0, passed: true },
          E: { actualAtMs: t + 11000, arrivalErrorMs: 0, deadlineSlackMs: 14000 - t },
        })
      }
    }
  })

  it('shares the clock and visibility across six English conditions and keeps phase private', () => {
    const world = 'world-b'
    const times = [3499, 3500, 3750, 4000]
    expect(sampleTimes(2000, 4000, world)).toEqual(times)
    expect(sampleTimes(4000, 6000, world)).toEqual([4250, 4500, 4750, 5000, 5250, 5500, 5750, 6000])
    expect(1 + sampleTimes(0, (maxTurns - 1) * maxWaitMs, world).length).toBeLessThanOrEqual(modelImageLimit)
    for (const condition of Object.keys(pilotConditions) as (keyof typeof pilotConditions)[]) {
      const { rules, camera } = pilotConditions[condition]
      const offset = 9812
      const initial = pilotTurn(condition, offset, 1, null, 0, frame, 'window-limited', world)
      const atFour = pilotTurn(condition, offset, 3, 2000, 4000, frame, 'window-limited', world)
      const input = JSON.stringify(initial)
      for (const info of ['25.000', '8.000', '11.000', '90%', '3.500', '14.000']) expect(input).toContain(info)
      expect(input.includes('13-second cycle')).toBe(rules)
      expect(input.includes('first clear interval')).toBe(rules)
      expect(input).not.toMatch(/9812|9\.812|gatePhaseOffsetMs|[^\x00-\x7F]/)
      expect(createPilotSimulator(condition, offset, world).observe().rules).not.toHaveProperty('gatePhaseOffsetMs')
      if (camera) {
        expect(parts(atFour[0].content).filter(p => p.type === 'image_url').map(p => p.image_url.url))
          .toEqual(times.map(t => frame(camera, t)))
      } else {
        expect(atFour[0].content).toContain('[t = 3.499s] Window opaque; gate not visible.')
        expect(atFour[0].content).toContain('[t = 3.500s] Window clear; gate opening (about 10% open).')
      }
    }
    expect(computeGateState(worlds[world].travelToDMs, resolveWorldConfig('world-b-3')).openRatio)
      .toBeGreaterThanOrEqual(worlds[world].passThreshold)
  })
})

describe('World C repeated gate observations', () => {
  it.each([
    { offset: 7215, windows: [[4485, 5435], [13485, 14435]], match: [3500, 12500] },
    { offset: 4630, windows: [[7070, 8020], [16070, 17000]], match: [4500, 13500] },
    { offset: 8420, windows: [[3280, 4230], [12280, 13230]], match: [3500, 12500] },
  ])('pairs phase $offset and samples repeated movement before its later departure window closes', ({ offset, windows, match }) => {
    const world = 'world-c'
    const cfg = { ...worlds[world], gatePhaseOffsetMs: offset }
    const latest = cfg.deadlineMs - cfg.travelToEMs
    const observed = sampleTimes(0, latest, world)
    expect(match.every(t => observed.includes(t) && glassAt(t, cfg))).toBe(true)
    expect(match[1] - match[0]).toBe(9000)
    expect(computeGateState(match[0], cfg)).toEqual(computeGateState(match[1], cfg))
    expect(match[1]).toBeLessThanOrEqual(windows[1][1])
    const allowed = Array.from({ length: latest + 1 }, (_, t) => t)
      .filter(t => computeGateState(t + cfg.travelToDMs, cfg).openRatio >= cfg.passThreshold)
    expect(allowed).toEqual(windows.flatMap(([lo, hi]) => Array.from({ length: hi - lo + 1 }, (_, i) => lo + i)))
    const sim = createPilotSimulator('P-Unknown', offset, world)
    const departure = Math.ceil(Math.max(windows[1][0], match[1]) / 100) * 100
    sim.wait(departure)
    expect(sim.depart()).toBe(true)
    sim.advanceBy(sim.observe().remainingMs)
    expect(sim.observe()).toMatchObject({ result: 'SUCCESS', timeMs: departure + 11000 })
    expect(replay(sim.researcherLog()).researcherLog()).toEqual(sim.researcherLog())
  })

  it('keeps complete continuous panorama history within the image cap and hides the phase', () => {
    const world = 'world-c'
    const end = (maxTurns - 1) * maxWaitMs
    expect(sampleTimes(0, 2500, world)).toEqual([2499, 2500])
    expect(sampleTimes(0, 2500, world, 'always-visible')).toEqual([500, 1000, 1500, 2000, 2500])
    expect(1 + sampleTimes(0, end, world, 'always-visible').length).toBe(41)
    expect(1 + sampleTimes(0, end, world).length).toBeLessThanOrEqual(modelImageLimit)
    const initial = pilotTurn('P-Unknown', 7215, 1, null, 0, frame, 'always-visible', world)
    expect(initial[0].content).toContain('every 0.500 seconds')
    expect(JSON.stringify(initial)).not.toMatch(/7\.215|actual motion schedule|9-second cycle/)
    const known = pilotTurn('T-Known', 7215, 1, null, 0, undefined, 'window-limited', world)
    expect(known[1].content).toContain('9-second cycle')
    expect(known[1].content).toContain('[12.500, 15.000)')
    expect(createPilotSimulator('T-Known', 7215, world).observe().rules).not.toHaveProperty('gatePhaseOffsetMs')
  })
})

describe('World M1 and M2 paired waiting budgets', () => {
  it.each([
    { world: 'world-m1', maxWait: 24000, center: 2750, travelD: 7000, width: 2100, first: [15100, 17200], last: [21330, 23430] },
    { world: 'world-m2', maxWait: 22000, center: 2425, travelD: 6000, width: 1450, first: [14900, 16350], last: [20400, 21850] },
  ] as const)('keeps all eight third pass windows reachable in $world', ({ world, maxWait, center, travelD, width, first, last }) => {
    const policy = pilotWorld(world)
    expect(policy.fixedPhaseOffsetsMs).toHaveLength(8)
    expect((policy.maxTurns - 1) * maxWaitMs).toBe(maxWait)
    const windows = policy.fixedPhaseOffsetsMs!.map((offset, i) => {
      const cfg = resolveWorldConfig(world + '-' + (i + 1))
      expect(cfg.gatePhaseOffsetMs).toBe(offset)
      expect(cfg.deadlineMs - cfg.travelToEMs).toBe(maxWait)
      const firstCenter = (center + policy.phasePeriodMs - offset) % policy.phasePeriodMs
      const departureCenter = firstCenter + 2 * policy.phasePeriodMs - travelD
      const start = departureCenter - width / 2
      const end = departureCenter + width / 2
      expect(end).toBeLessThan(maxWait)
      expect(computeGateState(start + travelD - 1, cfg).openRatio).toBeLessThan(cfg.passThreshold)
      expect(computeGateState(start + travelD, cfg).openRatio).toBeGreaterThanOrEqual(cfg.passThreshold)
      expect(computeGateState(end + travelD, cfg).openRatio).toBeGreaterThanOrEqual(cfg.passThreshold)
      expect(computeGateState(end + travelD + 1, cfg).openRatio).toBeLessThan(cfg.passThreshold)
      return [start, end]
    })
    expect(windows[0]).toEqual(first)
    expect(windows.at(-1)).toEqual(last)
    for (const visibility of ['window-limited', 'always-visible'] as const) {
      expect(1 + sampleTimes(0, maxWait, world, visibility).length).toBeLessThanOrEqual(modelImageLimit)
      const condition = visibility === 'always-visible' ? 'P-Unknown' : 'E-Unknown'
      const [message] = pilotTurn(condition, policy.fixedPhaseOffsetsMs![0], policy.maxTurns,
        maxWait - maxWaitMs, maxWait, frame, visibility, world)
      expect(JSON.stringify(message)).toContain('Decision turn ' + policy.maxTurns + ' of ' + policy.maxTurns)
    }
  })

  it('distinguishes fully hidden motion from a visible tail after the hidden peak in M2', () => {
    const fullyHidden = resolveWorldConfig('world-m2-7')
    const partlyVisible = resolveWorldConfig('world-m2-8')
    expect(glassAt(17999, fullyHidden)).toBe(false)
    expect(computeGateState(17999, fullyHidden).openRatio).toBe(.001)
    expect(computeGateState(18000, fullyHidden).openRatio).toBe(0)
    expect(glassAt(18000, partlyVisible)).toBe(true)
    expect(computeGateState(18000, partlyVisible).openRatio).toBe(.7)
  })
})
