import {pilotVersion,pilotSeeds,pilotModel,matchesModel} from './pilot-version.mjs'
import assert from 'node:assert/strict'
import { readFile, writeFile } from 'node:fs/promises'
import { build } from 'vite'
const root=process.argv[2]
assert(root,'Expected a pilot directory')
async function moduleFrom(entry){
  const bundle=await build({logLevel:'error',build:{write:false,lib:{entry,formats:['es']}}})
  return import('data:text/javascript;base64,'+Buffer.from(bundle[0].output[0].code).toString('base64'))
}
const {experiment,predictionPrompt,targetSpeed,pilotRun,pilotSettings,predictionInput}=await moduleFrom('src/experiment.ts')
const model=pilotModel(experiment.model)
const version=pilotVersion(process.argv.slice(3))
const settings=pilotSettings(version)
const rows=[]
for(const seed of pilotSeeds()){
  const run=pilotRun(seed,version)
  for(const view of experiment.views){
    const r=JSON.parse(await readFile(root+'/'+view+'-'+seed+'.json','utf8'))
    assert.ok(matchesModel(r.model,model),'Unexpected model')
    assert.equal(r.view,view)
    assert.equal(r.seed,seed)
    assert.equal(r.speed,targetSpeed(seed))
    assert.equal(r.truth,'S'+run.slot)
    assert.equal(r.correct,r.text===r.truth)
    const count=predictionInput(seed,view,()=>'',settings.intervalSeconds*experiment.tickRate,version).content.length-1
    assert.equal(r.frames,count)
    assert.equal(r.images,Math.ceil(count/9))
    assert.equal(r.scenario??experiment.scenario,settings.scenario)
    assert.equal(r.valid,/^S[0-3]$/.test(r.text))
    assert.ok(r.responseId && !rows.some(x=>x.responseId===r.responseId))
    rows.push({...r,finalForkSeconds:run.second,leadSeconds:run.second-settings.cutoffSeconds,arrivalSeconds:run.arrival})
  }
}
const scores=Object.fromEntries(experiment.views.map(view=>[view,rows.filter(r=>r.view===view&&r.correct).length]))
const summary={apiBase:experiment.apiBase,model,
  prompt:'Read each 3 by 3 grid from left to right, then top to bottom. '+predictionPrompt,
  ...settings,scores,rows}
await writeFile(root+'/summary.json',JSON.stringify(summary,null,2)+'\n')
console.table(rows.map(({seed,view,text,truth,correct})=>({seed,view,text,truth,correct})))
console.log(scores)
