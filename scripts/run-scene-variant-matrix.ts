import {existsSync,readFileSync} from 'node:fs'
import {join} from 'node:path'
import {spawnSync} from 'node:child_process'
import {updateExperimentMatrix} from '../src/study/experiment-matrix'

const root='results/scene-variants'
const conditions=['text-overhead','text-first-person','text-only','image-overhead','image-first-person']
let stopped=false
matrix: for(const scene of [3,4])for(const condition of conditions)for(const run of [1,2,3]){
  const dir=join(root,`scene-${scene}-${condition}-run-${String(run).padStart(3,'0')}`),cp=join(dir,'checkpoint.json')
  if(existsSync(cp)){
    const state=JSON.parse(readFileSync(cp,'utf8'))
    if(['acquired','not_acquired'].includes(state.status)&&state.result!=='action_budget'){updateExperimentMatrix(root);continue}
  }
  console.log(`\n=== Scene ${scene} / ${condition} / run ${run} ===`)
  const result=spawnSync(process.execPath,['--import','tsx','scripts/scene-variant-single.ts',String(scene),condition,String(run),dir],{stdio:'inherit',env:{...process.env,ALLOW_DEFERRED_SCENE3:'all'}})
  updateExperimentMatrix(root)
  if(result.status!==0)throw Error(`Runner crashed for scene ${scene}, ${condition}, run ${run}`)
  const state=JSON.parse(readFileSync(cp,'utf8'))
  if(state.status==='paused'){
    console.log(`Batch stopped safely at ${dir}: ${state.pause}`)
    stopped=true;break matrix
  }
}
updateExperimentMatrix(root)
console.log(stopped?'PAUSED_RESUMABLE':'COMPLETE')
