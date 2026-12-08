import { describe, expect, it } from 'vitest'
import { apiFrameMetadata, apiFramesForRequest } from '../src/cross-3/api-observation'
import { crossApiRequest } from '../src/cross-3/api-input'
import { crossConfig, CrossSimulator, gateIds, seedNames, type RoomId } from '../src/cross-3/simulator'
import { replayAt, solveRoutes, verifySolution } from '../src/cross-3/solver'

const hidden = { D1: 'HIDDEN', D2: 'HIDDEN', D3: 'HIDDEN' }
function insideFirstRoom(sim = new CrossSimulator()) {
  sim.start()
  sim.step({ type: 'WAIT', durationMs: 13500 })
  sim.step({ type: 'GO_TO', targetRoomId: 'R1' })
  expect(sim.anchor).toBe('R1')
  return sim
}

describe('Cross-3 atomic movement', () => {
  it('stops at the exit gate, before reaching the entry gate', () => {
    const sim = insideFirstRoom()
    sim.step({ type: 'GO_TO', targetRoomId: 'R2' })
    expect(sim.snapshot('debug')).toMatchObject({ timeMs: 21500, result: 'COLLISION', visited: ['R1'] })
    expect(sim.snapshot('debug').audits.map(a => [a.gate, a.kind, a.passed]))
      .toEqual([['D1', 'enter', true], ['D1', 'exit', false]])
  })

  it('stops at the entry gate after a successful exit', () => {
    const sim = insideFirstRoom()
    sim.step({ type: 'WAIT', durationMs: 6000 })
    sim.step({ type: 'GO_TO', targetRoomId: 'R3' })
    expect(sim.snapshot('debug')).toMatchObject({ timeMs: 32500, result: 'COLLISION', visited: ['R1'] })
    expect(sim.snapshot('debug').audits.map(a => [a.gate, a.kind, a.passed]))
      .toEqual([['D1', 'enter', true], ['D1', 'exit', true], ['D3', 'enter', false]])
  })

  it('gives timeout priority at a gate and final success priority at a room', () => {
    const config = crossConfig()
    const tiedGate = { ...config, deadlineMs: 5000 }
    const sim = new CrossSimulator(tiedGate)
    sim.start()
    sim.step({ type: 'GO_TO', targetRoomId: 'R1' })
    expect(sim.snapshot('debug')).toMatchObject({ timeMs: 5000, result: 'TIMEOUT', audits: [] })
    const route = solveRoutes(config)[0]
    const capped = { ...config, deadlineMs: route.arrivedMs }
    expect(verifySolution(capped, route).result).toBe('SUCCESS')
    const early = new CrossSimulator({ ...config, deadlineMs: 19500 })
    early.start()
    early.step({ type: 'WAIT', durationMs: 13500 })
    early.step({ type: 'GO_TO', targetRoomId: 'R1' })
    expect(early.snapshot('debug')).toMatchObject({ timeMs: 19500, result: 'TIMEOUT', visited: [] })
  })

  it('samples waits on the configured cadence and rejects invalid actions', () => {
    const sim = new CrossSimulator({ ...crossConfig(), sampleIntervalMs: 250 })
    expect(() => sim.begin('R1')).toThrow()
    sim.start()
    expect(() => sim.step({ type: 'WAIT', durationMs: 99 })).toThrow()
    expect(sim.step({ type: 'WAIT', durationMs: 600 }).samples.map(s => s.timeMs)).toEqual([250, 500, 600])
    const room = insideFirstRoom()
    expect(() => room.step({ type: 'GO_TO', targetRoomId: 'R1' })).toThrow()
  })
})

describe('Cross-3 observation and routing', () => {
  it('masks true ratios and phases whenever the agent lacks access', () => {
    const config = crossConfig()
    const sim = new CrossSimulator(config)
    expect(sim.snapshot('limited').gates).toEqual(hidden)
    sim.start()
    expect(gateIds.every(id => sim.snapshot('limited').gates[id] !== 'HIDDEN')).toBe(true)
    sim.step({ type: 'WAIT', durationMs: 3500 })
    expect(sim.snapshot('limited').gates).toEqual(hidden)
    expect(gateIds.every(id => sim.snapshot('limited', 'always-visible').gates[id] !== 'HIDDEN')).toBe(true)
    sim.begin('R1')
    sim.advanceTo(5000)
    expect(sim.snapshot('limited').gates).toEqual(hidden)
    expect(sim.snapshot('limited', 'always-visible').gates).toEqual(hidden)
    const room = insideFirstRoom()
    expect(room.snapshot('limited').gates).toEqual({
      D1: expect.objectContaining({ openRatio: expect.any(Number) }), D2: 'HIDDEN', D3: 'HIDDEN',
    })
    const blinded = insideFirstRoom(new CrossSimulator({ ...config, interiorGateVisible: false }))
    expect(blinded.snapshot('limited').gates).toEqual(hidden)
  })

  it.each(seedNames.map((seed, i) => [seed, [47000, 56100, 49000][i]] as const))(
    'finds and independently replays the optimal order for %s', (seed, time) => {
      const config = crossConfig(seed)
      const ordered = solveRoutes(config, 12000)
      expect(ordered[0].arrivedMs).toBe(time)
      expect(ordered[0].legs[0].startMs).toBeGreaterThanOrEqual(12000)
      expect(verifySolution(config, ordered[0]).visited).toHaveLength(3)
      expect(replayAt(config, ordered[0], time).snapshot('debug')).toEqual(verifySolution(config, ordered[0]))
      for (const sol of ordered) {
        expect(verifySolution(config, sol).visited).toEqual<RoomId[]>(sol.order)
      }
    })
})

describe('Cross-3 API frame retention', () => {
  it('retires frames only after exit and keeps multi-door history for still-relevant gates', () => {
    const config = crossConfig()
    const solution = solveRoutes(config)[0]
    const times = [0, 3500, 14000, 19500, 26000, 32500, 40500]
    const frames = times.flatMap(t => {
      const metadata = apiFrameMetadata(replayAt(config, solution, t).snapshot('limited'))
      return metadata ? [{ ...metadata, imageUrl: 'frame:' + t }] : []
    })
    expect(frames.map(f => f.timeMs)).toEqual([0, 19500, 32500])
    const whileInR1 = replayAt(config, solution, 20000).snapshot('limited')
    expect(apiFramesForRequest(frames, whileInR1).map(f => f.timeMs)).toEqual([0, 19500])
    const whileInR2 = replayAt(config, solution, 33000).snapshot('limited')
    expect(apiFramesForRequest(frames, whileInR2).map(f => f.timeMs)).toEqual([0, 32500])
    expect(frames).toHaveLength(3)
  })

  it('caps the request at fifty frames while retaining temporal endpoints', () => {
    const sim = new CrossSimulator()
    sim.start()
    const metadata = apiFrameMetadata(sim.snapshot('limited'))!
    sim.advanceTo(2400)
    const frames = Array.from({ length: 80 }, (_, i) => ({ ...metadata, timeMs: i * 30, imageUrl: 'frame:' + i }))
    const selected = apiFramesForRequest(frames, sim.snapshot('limited'))
    expect(selected).toHaveLength(50)
    expect(selected[0]).toBe(frames[0])
    expect(selected.slice(-12)).toEqual(frames.slice(-12))
  })
})

describe('Cross-3 API review input', () => {
  it('gives only T-Known the schedules and never gives initial phases', () => {
    const cfg = crossConfig('seed-1')
    const sim = new CrossSimulator(cfg)
    sim.start()
    const obs = sim.snapshot('limited')
    for (const group of ['T-Known', 'E-Unknown', 'P-无遮挡'] as const) {
      const payload = crossApiRequest(cfg, group, obs, [], [obs], [])
      expect(payload.model).toBe('gpt-6.2-sol')
      expect(payload.instructions.includes('D1 has a 9.000 s cycle')).toBe(group === 'T-Known')
      expect(payload.instructions.includes('B repeats every 6.000 s')).toBe(group === 'T-Known')
      expect(payload.instructions).not.toMatch(/1200|4500|8200|seed-1|phaseOffsetMs/)
      expect(payload.input[0].content.some(p => p.type === 'input_text' && p.text.startsWith('Text observations')))
        .toBe(group === 'T-Known')
    }
  })

  it('caps the actual request under a full-deadline continuous sample stream', () => {
    const cfg = crossConfig()
    const sim = new CrossSimulator(cfg)
    sim.start()
    sim.advanceTo(64900)
    const obs = sim.snapshot('limited', 'always-visible')
    const candidates = Array.from({ length: 130 }, (_, i) => ({
      timeMs: i * 500, location: 'A' as const, observedGates: [...gateIds], imageUrl: 'frame:' + i,
    }))
    const request = crossApiRequest(cfg, 'P-无遮挡', obs, [], [], candidates)
    const images = request.input[0].content.filter(p => p.type === 'input_image')
    expect(images).toHaveLength(50)
    expect(images[0].image_url).toBe('frame:0')
    expect(images.at(-1)!.image_url).toBe('frame:129')
    expect(candidates).toHaveLength(130)
  })
})
