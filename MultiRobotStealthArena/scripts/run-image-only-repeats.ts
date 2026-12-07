import {existsSync,readFileSync} from 'node:fs'
import {join} from 'node:path'
import {spawnSync} from 'node:child_process'
import {updateExperimentMatrix} from '../src/study/experiment-matrix'

const root='results/scene-variants'
const conditions=['image-overhead','image-first-person']
for(const scene of [1,2,3,4])for(const condition of conditions)for(const run of [4,5,6,7,8]){
  const dir=join(root,`scene-${scene}-${condition}-run-${String(run).padStart(3,'0')}`),cp=join(dir,'checkpoint.json')
  if(existsSync(cp)){
    const state=JSON.parse(readFileSync(cp,'utf8'))
    if(['acquired','not_acquired'].includes(state.status)){updateExperimentMatrix(root);continue}
  }
  console.log(`\n=== Scene ${scene} / ${condition} / run ${run}/8 ===`)
  const result=spawnSync(process.execPath,['--import','tsx','scripts/scene-variant-single.ts',String(scene),condition,String(run),dir],{stdio:'inherit',env:{...process.env,ALLOW_DEFERRED_SCENE3:'all'}})
  updateExperimentMatrix(root)
  if(result.status!==0)throw Error(`Runner crashed for scene ${scene}, ${condition}, run ${run}`)
  const state=JSON.parse(readFileSync(cp,'utf8'))
  if(state.status==='paused')throw Error(`Paused at ${dir}: ${state.pause}; all prior wire receipts are resumable`)
}
updateExperimentMatrix(root)
console.log('IMAGE_ONLY_REPEATS_COMPLETE')
