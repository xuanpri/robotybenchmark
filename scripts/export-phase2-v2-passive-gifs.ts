import {copyFileSync,existsSync,mkdirSync,readFileSync,writeFileSync} from 'node:fs'
import {join,resolve} from 'node:path'
import {spawnSync} from 'node:child_process'
import {createHash} from 'node:crypto'
import {exportSelected} from '../src/discrete/dynamics/export'
import type {Run} from '../src/discrete/dynamics/experiment'

const source=resolve('src/discrete/artifacts/phase2-v2')
const output=resolve('src/discrete/artifacts/phase2-v2-passive-gifs')
const ids=[
  'identical_loop-partial-unknown-passive-seed-102-attempt-1',
  'identical_loop-partial-unknown-passive-seed-102-attempt-2',
  'identical_loop-partial-unknown-passive-seed-102-attempt-3',
  'parametric_shift-partial-unknown-passive-seed-105-attempt-4',
  'parametric_shift-partial-unknown-passive-seed-106-attempt-4',
  'pattern_shift-partial-unknown-passive-seed-102-attempt-1',
  'pattern_shift-partial-unknown-passive-seed-102-attempt-2',
  'pattern_shift-partial-unknown-passive-seed-102-attempt-3',
  'pattern_shift-partial-unknown-passive-seed-102-attempt-4',
  'pattern_shift-partial-unknown-passive-seed-102-attempt-5',
  'pure_random-partial-unknown-passive-seed-101-attempt-1',
  'pure_random-partial-unknown-passive-seed-101-attempt-2',
]

mkdirSync(output,{recursive:true})
const runs=ids.map(id=>{
  const src=join(source,id,'run.json'),dir=join(output,id)
  mkdirSync(dir,{recursive:true})
  copyFileSync(src,join(dir,'run.json'))
  const publicHistory=join(source,id,'public-history.json')
  if(existsSync(publicHistory))copyFileSync(publicHistory,join(dir,'public-history.json'))
  return JSON.parse(readFileSync(src,'utf8')) as Run
})

// Render into the new presentation-only root, never into the protected source tree.
await exportSelected(output,runs)

const python=process.env.VIDEO_PYTHON??'/home/jiaxuanren/miniconda3/envs/opsd/bin/python'
const manifest=[]
for(const run of runs){
  const dir=join(output,run.id),gif=join(dir,'replay.gif')
  const encoded=spawnSync(python,['src/discrete/presentation/encode_gif.py',join(dir,'frames'),gif,'500'],{stdio:'inherit'})
  if(encoded.status!==0)throw Error(`GIF encoding failed: ${run.id}`)
  const bytes=readFileSync(gif)
  manifest.push({
    id:run.id,
    outcome:run.outcome,
    ticks:run.states.at(-1)?.tick??0,
    failure:['success','running'].includes(run.outcome)?null:run.outcome,
    attribution:run.attribution?.category??null,
    gif:`${run.id}/replay.gif`,
    bytes:bytes.length,
    sha256:createHash('sha256').update(bytes).digest('hex'),
  })
}
writeFileSync(join(output,'manifest.json'),JSON.stringify({source:'phase2-v2 read-only run.json',apiRequests:0,frameDurationMs:500,cases:manifest},null,2)+'\n')
console.log(JSON.stringify({output,cases:manifest.length},null,2))
