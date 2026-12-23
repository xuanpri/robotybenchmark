export function tick(value: number, label = 'tick'): number {
  if (!Number.isSafeInteger(value) || value < 0) {
    throw new RangeError(`${label} must be a nonnegative safe integer`)
  }
  return value
}

export class SimulationClock {
  #tick = 0

  constructor(readonly tickUs: number, readonly deadlineTick: number) {
    if (tick(tickUs, 'tick length') === 0 || tick(deadlineTick, 'deadline') === 0) {
      throw new RangeError('Tick length and deadline must be positive')
    }
    tick(tickUs * deadlineTick, 'deadline in microseconds')
  }

  get now() { return this.#tick }

  endFor(durationTicks: number) {
    if (tick(durationTicks, 'duration') === 0) throw new RangeError('Duration must be positive')
    return this.#tick + Math.min(durationTicks, this.deadlineTick - this.#tick)
  }

  commit(next: number) {
    if (tick(next) <= this.#tick || next > this.deadlineTick) {
      throw new RangeError('Invalid clock commit')
    }
    this.#tick = next
  }
}
