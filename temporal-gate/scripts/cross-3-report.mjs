import { readFile, writeFile } from 'node:fs/promises'
import { resolve } from 'node:path'
import { fileURLToPath } from 'node:url'

const configs = await Promise.all(['world-cross-3', 'world-cross-3-hard'].map(async world =>
  JSON.parse(await readFile(new URL('../configs/' + world + '.json', import.meta.url), 'utf8'))))

function phaseErrorMs(visit, seed) {
  if (visit.passed) return 0
  const config = configs.find(config => config.pairedOffsetPresets.some(preset => preset.name === seed))
  if (!config) throw new Error('Unknown paired seed in judgment log')
  const gate = config.gates[visit.gate]
  const preset = config.pairedOffsetPresets.find(preset => preset.name === seed)
  if (!gate) throw new Error('Unknown gate in judgment log')
  const { openingDurationMs, openHoldDurationMs, closingDurationMs, closedHoldDurationMs } = gate
  const period = openingDurationMs + openHoldDurationMs + closingDurationMs + closedHoldDurationMs
  const openAt = openingDurationMs * config.passThreshold
  const closeAt = openingDurationMs + openHoldDurationMs + closingDurationMs * (1 - config.passThreshold)
  const phase = ((visit.timeMs + preset[visit.gate]) % period + period) % period
  if (phase >= openAt && phase <= closeAt) return 0
  const previousClose = phase > closeAt ? closeAt : closeAt - period
  const nextOpen = phase < openAt ? openAt : openAt + period
  const lateMs = phase - previousClose
  const earlyMs = phase - nextOpen
  return lateMs < -earlyMs ? lateMs : earlyMs
}

export function crossTrialMetrics(row) {
  const first = row.judgments.find(judgment => judgment.kind === 'enter')
  return {
    firstGatePassed: first?.passed ?? false,
    firstGate: first ? {
      gate: first.gate,
      arrivalMs: first.timeMs,
      openRatio: first.openRatio,
      phaseErrorMs: phaseErrorMs(first, row.seed),
    } : null,
  }
}

export function crossReport(rows) {
  const trials = rows.map(row => ({ ...row, ...crossTrialMetrics(row) }))
  const conditions = [...new Set(trials.map(trial => trial.condition))]
  const groups = conditions.map(condition => {
    const runs = trials.filter(trial => trial.condition === condition)
    const totalRuns = runs.length
    const passedFirstGate = runs.filter(trial => trial.firstGatePassed).length
    const successes = runs.filter(trial => trial.outcome === 'SUCCESS').length
    return {
      condition, totalRuns, passedFirstGate, firstGatePassRate: passedFirstGate / totalRuns,
      successes, overallSuccessRate: successes / totalRuns,
      collisions: runs.filter(trial => trial.outcome === 'COLLISION').length,
      timeouts: runs.filter(trial => trial.outcome === 'TIMEOUT').length,
      incompleteRuns: runs.filter(trial => !['SUCCESS', 'COLLISION', 'TIMEOUT'].includes(trial.outcome)).length,
      meanSimulationMs: runs.reduce((sum, trial) => sum + trial.simulationMs, 0) / totalRuns,
      meanApiMs: runs.reduce((sum, trial) => sum + trial.apiMs, 0) / totalRuns,
    }
  })
  return { phaseErrorDefinition: 'Arrival time minus nearest safe-window edge (ms). Negative is early, positive is late, zero is within the window. First gate is null when no entry judgment occurred.', groups, trials }
}

if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  const [input, output] = process.argv.slice(2)
  if (!input) throw new Error('Usage: node scripts/cross-3-report.mjs <results.json> [report.json]')
  const report = JSON.stringify(crossReport(JSON.parse(await readFile(input, 'utf8'))), null, 2) + '\n'
  if (output) await writeFile(output, report)
  else process.stdout.write(report)
}
