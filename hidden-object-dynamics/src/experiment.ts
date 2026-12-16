import { calibration, catcherSpeed, makeRun, move, slots, tolerance, type Frame } from './layout'

export const experiment = {
  scenario: 'hidden-object-dynamics-v1',
  views: ['front', 'top'],
  tickRate: 120,
  decisionTicks: 30,
  apiBase: 'https://home.conc.tech:9999',
  model: null,
} as const

export type Condition = typeof experiment.views[number]
export type Action = 'S0' | 'S1' | 'S2' | 'S3' | 'STAY'

// One speed per seed shared by the two cameras. Balance exits in blocks of four.
const speeds = slots.map(() => [] as number[])
for (let i = 20; i <= 80; i++) {
  const speed = i / 10
  if (!calibration.includes(speed)) speeds[makeRun(speed).slot].push(speed)
}

export function targetSpeed(seed: number) {
  if (!Number.isSafeInteger(seed) || seed < 0) throw new RangeError('Invalid seed')
  const block = Math.floor(seed / 4)
  let state = (block ^ 0x71a93c) >>> 0
  function next(limit: number) {
    state = (Math.imul(1664525, state) + 1013904223) >>> 0
    return Math.floor(state / 4294967296 * limit)
  }
  const order = [0, 1, 2, 3]
  for (let i = 3; i > 0; i--) {
    const j = next(i + 1)
    const tmp = order[i]
    order[i] = order[j]
    order[j] = tmp
  }
  const pool = speeds[order[seed % 4]]
  return pool[next(pool.length)]
}

// Only the captured image and elapsed time cross the observation boundary.
// Calibration clips must be rendered with the same camera as the target.
export function createEpisode(seed: number, view: Condition,
  capture: (frame: Frame, camera: Condition) => string) {
  if (!experiment.views.includes(view)) throw new RangeError('Invalid camera')
  const run = makeRun(targetSpeed(seed))
  let tick = 0
  let catcher = 0
  const history: {time:number, action:Action, catcher:number}[] = []
  const time = () => Math.min(tick / experiment.tickRate, run.arrival)
  const done = () => time() >= run.arrival
  function observe() {
    const t = time()
    return {time:t, done:done(), image:capture({
      ball:run.at(t), target:true, catcher, lower:0, result:done() ? run.slot : undefined,
    },view)}
  }
  function step(action:Action) {
    if (done()) throw new Error('Episode complete')
    if (!['S0','S1','S2','S3','STAY'].includes(action)) throw new RangeError('Invalid action')
    const from = time()
    const goal = action === 'STAY' ? catcher : slots[Number(action[1])]
    history.push({time:from, action, catcher})
    tick += experiment.decisionTicks
    catcher = move(catcher, goal, time()-from)
    return observe()
  }
  function score() {
    if (!done()) throw new Error('Episode still active')
    const distance = Math.abs(catcher-slots[run.slot])
    return {seed,view,success:Number(distance<=tolerance),distance,exit:run.slot,
      arrival:run.arrival, catcher, history:history.slice()}
  }
  return {observe,step,score}
}

export function oracle(seed:number) {
  const run = makeRun(targetSpeed(seed))
  return {action:('S'+run.slot) as Action, arrival:run.arrival,
    lead:run.arrival-Math.abs(slots[run.slot])/catcherSpeed}
}

// Exit prediction is separate from the interactive catcher task.
export const predictionPrompt = [
  '截图按时间顺序排列。小球沿轨道运动，途中可能被遮挡。',
  '先观察白球的运动和落点，再判断红球最终会从哪个出口落下。',
  '只输出一个出口编号（S0、S1、S2 或 S3）。',
].join('\n')

type Capture = (frame: Frame, view: Condition) => string

export function predictionInput(seed: number, view: Condition, capture: Capture, interval = 30) {
  if (!experiment.views.includes(view)) throw new RangeError('Invalid camera')
  if (!Number.isSafeInteger(interval) || interval < 1) throw new RangeError('Invalid interval')
  const content: ({type:'text', text:string} | {type:'image_url', image_url:{url:string}})[] =
    [{type:'text', text:predictionPrompt}]
  const add = (frame:Frame) => {
    content.push({type:'image_url', image_url:{url:capture(frame,view)}})
  }
  const target = makeRun(targetSpeed(seed))
  // Use one common cutoff before even the fastest target reaches a slot.
  const cutoff = 5.5 * experiment.tickRate
  if (cutoff >= target.arrival * experiment.tickRate) throw new Error('Prediction cutoff too late')
  for (const speed of calibration) {
    const run = makeRun(speed)
    for (let tick=0; tick<run.arrival*experiment.tickRate; tick+=interval) {
      add({ball:run.at(tick/experiment.tickRate), catcher:0, target:false, lower:0})
    }
    const ball = run.at(run.arrival)
    ball.y = .33
    add({ball, catcher:0, target:false, lower:1.6, result:run.slot})
  }
  for (let tick=0; tick<=cutoff; tick+=interval) {
    add({ball:target.at(tick/experiment.tickRate), catcher:0, target:true, lower:0})
  }
  return {role:'user' as const, content}
}
