import assert from 'node:assert/strict'
import {readFile,writeFile} from 'node:fs/promises'
const lines=['# Hidden Object Dynamics · V3–V5','',
  'Each track uses three paired GPT-6.2 Sol predictions per camera. V2 is the previous reference run. Each request contains a single view, eight complete white calibration runs and a red target sampled every 0.5 seconds. The final target frame is 1–2 seconds before the last fork.','',
  '| Track | Front | Overhead | Cutoff (s) | Frames | Grids |',
  '|---|---:|---:|---:|---:|---:|']
const rows=['','## Paired predictions','','| Track | Seed | Speed (m/s) | Last fork (s) | Lead (s) | Truth | Front | Overhead |','|---|---:|---:|---:|---:|---|---|---|']
const ids=new Set(),scores={front:0,top:0}
let base
for(const v of [2,3,4,5]){
  const root='sol62-v'+v+'-half-second'
  const data=JSON.parse(await readFile('results/'+root+'/summary.json','utf8'))
  base??=data
  for(const field of ['apiBase','model','prompt','calibration','intervalSeconds'])assert.deepEqual(data[field],base[field])
  assert.equal(data.scenario,'hidden-object-dynamics-v'+v)
  assert.equal(data.rows.length,6)
  const label=['V2 Original','V3 Grand horseshoe','V4 Folded comb','V5 Twin peaks'][v-2]
  const {frames,images}=data.rows[0]
  lines.push(`| [${label}](${root}/summary.json) | ${data.scores.front}/3 | ${data.scores.top}/3 | ${data.cutoffSeconds} | ${frames} | ${images} |`)
  for(const r of data.rows){
    assert.ok(r.responseId&&!ids.has(r.responseId))
    ids.add(r.responseId)
    assert.equal(r.frames,frames)
    assert.equal(r.images,images)
    assert.ok(r.leadSeconds>=1&&r.leadSeconds<=2)
    const reference=base.rows.find(x=>x.seed===r.seed&&x.view===r.view)
    assert.equal(r.speed,reference.speed)
    assert.equal(r.truth,reference.truth)
    if(v>2)scores[r.view]+=Number(r.correct)
  }
  for(const seed of [0,1,2]){
    const [f,t]=['front','top'].map(view=>data.rows.find(r=>r.view===view&&r.seed===seed))
    const link=r=>'['+(r.text||'Empty')+']('+root+'/'+r.view+'-'+seed+'.json)'
    rows.push(`| V${v} | ${seed} | ${f.speed} | ${f.finalForkSeconds.toFixed(3)} | ${f.leadSeconds.toFixed(3)} | ${f.truth} | ${link(f)} | ${link(t)} |`)
  }
}
lines.push('',`V3–V5 total across nine paired cases: front ${scores.front}/9, overhead ${scores.top}/9.`,...rows,'','## Interpretation','',
 'The three new layouts share the same three speeds, gate choices and exit labels. S2 is absent. These are repeated cases under different geometry, with a wider front camera than V2. The scores describe this pilot and cannot establish a general camera advantage. Each completed prediction is scored once by exact label match.','',
 '## Shared prompt','',base.prompt,'')
await writeFile('results/V3-V5.md',lines.join('\n'))
console.log(scores)
