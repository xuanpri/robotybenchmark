import assert from 'node:assert/strict'
import { build } from 'vite'
const bundle = await build({ logLevel:'error', build:{write:false,
  lib:{entry:'src/experiment.ts',formats:['es']}} })
const {createEpisode,experiment,oracle,targetSpeed,predictionInput,predictionPrompt,pilotSettings,pilotRun} = await import(
  'data:text/javascript;base64,'+Buffer.from(bundle[0].output[0].code).toString('base64'))
const counts = [0,0,0,0]
for (let seed=0; seed<50; seed++) {
  const plan = oracle(seed)
  assert.ok(plan.lead>0)
  assert.equal(targetSpeed(seed),targetSpeed(seed))
  const traces = []
  for (const view of experiment.views) {
    const trace = []
    const episode = createEpisode(seed,view,(frame,camera)=>{
      assert.equal(view,camera)
      trace.push([frame.ball.toArray(),frame.catcher,frame.result])
      return 'mock-image'
    })
    let obs=episode.observe()
    assert.throws(()=>episode.score())
    while(!obs.done){
      assert.equal(trace.at(-1)[2],undefined)
      obs=episode.step(plan.action)
    }
    const result=episode.score()
    assert.equal(result.success,1)
    assert.equal(result.arrival,plan.arrival)
    if(view==='front') counts[result.exit]++
    traces.push(trace)
    const idle=createEpisode(seed,view,()=> 'mock-image')
    while(!idle.step('STAY').done) {}
    assert.equal(idle.score().success,0)
  }
  assert.deepEqual(traces[0],traces[1])
}
assert.ok(Math.max(...counts)-Math.min(...counts)<=1)
console.log('50 paired seeds passed. Exit counts',counts)

assert.throws(()=>predictionInput(0,'both',()=>''),/camera/)
for(let seed=0;seed<50;seed++){
  const paired=experiment.views.map(view=>{
    const frames=[]
    const input=predictionInput(seed,view,(frame,camera)=>{
      assert.equal(camera,view)
      if(frame.target) assert.equal(frame.result,undefined)
      frames.push([frame.ball.toArray(),frame.catcher,frame.target,frame.result])
      return 'mock-'+camera
    })
    assert.deepEqual(input.content[0],{type:'text',text:predictionPrompt})
    assert.ok(input.content.slice(1).every(part=>part.image_url.url==='mock-'+view))
    assert.equal(frames.filter(f=>f[3]!==undefined).length,4)
    assert.equal(frames.filter(f=>f[2]).length,23)
    return frames
  })
  assert.deepEqual(...paired)
}
console.log('Paired visual prediction inputs passed')

for (const version of [2,3,4,5]) for (const seed of [0,1,2]) {
  const settings=pilotSettings(version)
  const run=pilotRun(seed,version)
  const lead=run.second-settings.cutoffSeconds
  assert.ok(lead>=1 && lead<=2)
  const sequences=experiment.views.map(view=>{
    const trace=[]
    predictionInput(seed,view,(frame,camera)=>{
      assert.equal(camera,view)
      if(frame.target) assert.equal(frame.result,undefined)
      trace.push([frame.target,frame.ball.toArray(),frame.result])
      return 'mock-image'
    },60,version)
    assert.equal(trace.filter(f=>f[0]).length,1+settings.cutoffSeconds*2)
    assert.equal(trace.filter(f=>f[2]!==undefined).length,8)
    if(version===2)assert.equal(trace.length,240)
    assert.deepEqual(trace.at(-1)[1],run.at(settings.cutoffSeconds).toArray())
    return trace
  })
  assert.deepEqual(...sequences)
}
console.log('V2–V5 pilot inputs matched across views')

const {pilotSeeds}=await import('./pilot-version.mjs')
const panel=[...pilotSeeds([]),...pilotSeeds(['--extra'])]
assert.equal(new Set(panel.map(targetSpeed)).size,8)
for(let v=1;v<=5;v++){
  const counts=[0,0,0,0]
  const settings=pilotSettings(v)
  for(const seed of panel){
    const run=pilotRun(seed,v)
    assert.ok(!settings.calibration.includes(targetSpeed(seed)))
    counts[run.slot]++
    const pair=experiment.views.map(view=>{
      const frames=[]
      predictionInput(seed,view,f=>{
        if(f.target)assert.equal(f.result,undefined)
        frames.push([f.target,f.ball.toArray(),f.result])
        return ''
      },settings.intervalSeconds*experiment.tickRate,v)
      return frames
    })
    assert.deepEqual(...pair)
  }
  assert.deepEqual(counts,[2,2,2,2])
  console.log('V'+v,'paired exit counts',counts)
}
