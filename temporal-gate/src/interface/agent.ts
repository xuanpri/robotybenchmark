import { Simulator, type AgentAction, type Observation, type Sample, type RenderSnapshot } from '../core/simulator'
import { worlds, type WorldId, type Condition } from '../core/world'

export type { AgentAction } from '../core/simulator'
export type StepResult = { observation: Observation; samples: Sample[] }
export interface AgentInterface {
  reset(configId: string, condition: Condition): Observation
  observe(): Observation
  step(action: AgentAction): StepResult
  captureFrame?(): string
}

type CaptureFrame = (snapshot: Extract<RenderSnapshot, { mode: 'limited' }>) => string

export function createAgent(capture?: CaptureFrame): AgentInterface {
  return createAgentSession(capture).agent
}

export function createAgentSession(capture?: CaptureFrame) {
  let sim = new Simulator('world-a', worlds['world-a'], 'unknown')
  const agent: AgentInterface = {
    reset(configId, condition) {
      if (!Object.hasOwn(worlds, configId)) throw new RangeError('Unknown world')
      if (condition !== 'known' && condition !== 'unknown') throw new RangeError('Unknown condition')
      sim = new Simulator(configId, worlds[configId as WorldId], condition)
      sim.start()
      return sim.observe()
    },
    observe: () => sim.observe(),
    step(action) {
      let samples: Sample[] = []
      switch (action.type) {
        case 'OBSERVE': return { observation: sim.observeAction(), samples }
        case 'WAIT': samples = sim.wait(action.durationMs); break
        case 'DEPART':
          if (sim.depart()) sim.advanceBy(sim.observe().remainingMs)
          break
        default: throw new RangeError('Unknown agent action')
      }
      return { observation: sim.observe(), samples }
    },
    ...(capture && { captureFrame: () => capture(sim.snapshot('limited')) }),
  }
  return {
    agent,
    exportAgentLog: () => sim.agentLog(),
    exportResearcherLog: () => sim.researcherLog(),
  }
}
