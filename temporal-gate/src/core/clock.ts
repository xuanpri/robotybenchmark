import { integerMs } from './world'

export class SimulationClock {
  #timeMs = 0
  get timeMs() { return this.#timeMs }

  advanceTo(timeMs: number) {
    if (integerMs(timeMs) < this.#timeMs) throw new RangeError('Clock cannot run backwards')
    this.#timeMs = timeMs
  }
}
