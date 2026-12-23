import { readFileSync } from 'node:fs'
import { compileScenario, parseRecipe } from '../src/compiler'
import type { Action, Sensor } from '../src/contracts'
import { createEpisode } from '../src/runner'

const [file] = process.argv.slice(2)
if (!file || process.argv.length !== 3) throw new Error('Usage: replay <replay-request.json>')
const request = parseRecipe(readFileSync(file, 'utf8')) as {
  recipe: unknown
  sensor: Sensor
  member?: string
  actions: Action[]
}
if (!request || !Array.isArray(request.actions) || (request.sensor !== 'partial' && request.sensor !== 'full')) {
  throw new Error('A replay needs a recipe, a sensor and an action array')
}
const episode = createEpisode(compileScenario(request.recipe, request.member), request.sensor)
const commands = request.actions.map(action => episode.agent.execute(action))
console.log(JSON.stringify({ version: 1, request, commands, trace: episode.inspect() }, null, 2))
