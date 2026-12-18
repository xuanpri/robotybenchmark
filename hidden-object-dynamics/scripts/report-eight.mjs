import assert from 'node:assert/strict'
import {readFile,writeFile} from 'node:fs/promises'
import {build} from 'vite'
import {pilotSeeds} from './pilot-version.mjs'

const bundle=await build({logLevel:'error',build:{write:false,lib:{entry:'src/experiment.ts',formats:['es']}}})
const {experiment,pilotRun,pilotSettings,targetSpeed,predictionPrompt,predictionInput}=await import(
  'data:text/javascript;base64,'+Buffer.from(bundle[0].output[0].code).toString('base64'))
const seeds=[...pilotSeeds([]),...pilotSeeds(['--extra'])]
const ids=new Set(),rows=[],totals=[]
const details=['','## Paired cases','','| Track | Round | Seed | Speed (m/s) | Lead (s) | Truth | Front | Overhead |','|---|---:|---:|---:|---:|---|---|---|']
const text=['# Hidden Object Dynamics · Eight rounds per track','',
  'Each track has two cases per exit. Rounds 1–3 are the original trials. Rounds 4–8 use five new launch speeds shared across all five tracks. Both cameras observe the same runs. The simulator determines the exits.','',
  '| Track | New front | New overhead | All front | All overhead | Interval (s) | Cutoff (s) |','|---|---:|---:|---:|---:|---:|---:|']
const read=async path=>JSON.parse(await readFile('results/'+path,'utf8'))
const prompt='Read each 3 by 3 grid from left to right, then top to bottom. '+predictionPrompt
function score(cases){
  return Object.fromEntries(experiment.views.map(v=>[v,cases.filter(r=>r.view===v&&r.correct).length]))
}
for(let v=1;v<=5;v++){
  const old=v===1?'sol62-pilot':'sol62-v'+v+'-half-second'
  const extra='sol62-v'+v+'-extra'
  const settings=pilotSettings(v)
  const original=await read(old+'/summary.json')
  assert.equal(original.prompt,prompt)
  assert.equal(original.cutoffSeconds,settings.cutoffSeconds)
  assert.equal(original.intervalSeconds,settings.intervalSeconds)
  const counts=[0,0,0,0]
  for(const [i,seed] of seeds.entries()){
    const run=pilotRun(seed,v)
    const dir=i<3?old:extra
    const predictions=[]
    counts[run.slot]++
    for(const view of experiment.views){
      const file=dir+'/'+view+'-'+seed+'.json'
      const r=await read(file)
      assert.equal(r.seed,seed)
      assert.equal(r.view,view)
      assert.equal(r.speed,targetSpeed(seed))
      assert.equal(r.scenario??experiment.scenario,settings.scenario)
      assert.equal(r.model,experiment.model)
      assert.ok(r.responseId&&!ids.has(r.responseId))
      ids.add(r.responseId)
      assert.equal(r.truth,'S'+run.slot)
      assert.equal(r.correct,r.text===r.truth)
      assert.equal(r.valid,/^S[0-3]$/.test(r.text))
      const count=predictionInput(seed,view,()=>'',settings.intervalSeconds*experiment.tickRate,v).content.length-1
      assert.equal(r.frames,count)
      assert.equal(r.images,Math.ceil(count/9))
      if(i<3)assert.equal(original.rows.find(x=>x.view===view&&x.seed===seed).responseId,r.responseId)
      rows.push({version:v,round:i+1,file,...r,leadSeconds:run.second-settings.cutoffSeconds})
      predictions.push('['+(r.valid?r.text:'Invalid')+']('+file+')')
    }
    details.push('| V'+v+' | '+[i+1,seed,targetSpeed(seed),(run.second-settings.cutoffSeconds).toFixed(3),'S'+run.slot,...predictions].join(' | ')+' |')
  }
  assert.deepEqual(counts,[2,2,2,2])
  const group=rows.filter(r=>r.version===v)
  const added=score(group.slice(6)),all=score(group)
  totals.push({version:v,...settings,counts,added,all})
  text.push(`| V${v} | ${added.front}/5 | ${added.top}/5 | ${all.front}/8 | ${all.top}/8 | ${settings.intervalSeconds} | ${settings.cutoffSeconds} |`)
}
const all=score(rows),added=score(rows.filter(r=>r.round>3))
assert.equal(ids.size,80)
text.push(`| Total | ${added.front}/25 | ${added.top}/25 | ${all.front}/40 | ${all.top}/40 | | |`,...details,'','## Method','',
 'Each GPT-6.2 Sol request predicts one exit from chronological grids. Scores use the first completed response per case and exact label matching after trimming whitespace. HTTP failures are excluded. All 80 response IDs are distinct. Lead is the time between the last target frame and the final fork.','',
 'V1 uses four calibration balls and a shorter observation interval. V2–V5 use eight calibration balls and share the same exit mapping. The same speeds recur across layouts, so the pooled counts describe repeated cases.','',prompt,'','[Machine-readable results](eight-rounds.json)','')
await writeFile('results/eight-rounds.json',JSON.stringify({model:experiment.model,prompt,added,all,totals,rows},null,2)+'\n')
await writeFile('results/eight-rounds.md',text.join('\n'))
console.log(text.slice(4,12).join('\n'))
