import assert from 'node:assert/strict'
import {readFile,writeFile} from 'node:fs/promises'
import {createHash} from 'node:crypto'
import {matchesModel} from './pilot-version.mjs'

const read=async path=>JSON.parse(await readFile('results/'+path,'utf8'))
const ids=new Set()
const lines=['# GPT-6.2 Astra and Sol · matched V2 and V3 runs','',
  'Each model received the same prompt and images for each track, seed and camera. The Sol reference uses its first three runs. Each trial included eight white calibration runs and 22 red target frames from 0 to 10.5 seconds at 0.5-second intervals.','',
  '| Track | Camera | Astra | Sol |','|---|---|---:|---:|']
const cases=['','| Track | Round | Speed (m/s) | Truth | Astra front | Astra overhead | Sol front | Sol overhead |','|---|---:|---:|---|---|---|---|---|']
for(const v of [2,3]){
  const roots=['astra62-v'+v,'sol62-v'+v+'-half-second']
  const data=await Promise.all(roots.map(r=>read(r+'/summary.json')))
  for(const key of ['prompt','scenario','apiBase','intervalSeconds','cutoffSeconds','calibration'])assert.deepEqual(data[0][key],data[1][key])
  assert.deepEqual(data.map(d=>d.model),['gpt-6.2-astra','gpt-6.2-sol'])
  for(const view of ['front','top']){
    const scores=data.map(d=>d.rows.filter(r=>r.view===view&&r.correct).length)
    lines.push('| V'+v+' | '+(view==='top'?'Overhead':'Front')+' | '+scores.join('/3 | ')+'/3 |')
  }
  for(const seed of [0,1,2]){
    const {speed,truth}=data[0].rows.find(r=>r.seed===seed)
    const answers=[]
    for(const [i,d] of data.entries())for(const view of ['front','top']){
      const row=d.rows.find(r=>r.seed===seed&&r.view===view)
      assert.ok(matchesModel(row.model,d.model))
      assert.equal(row.truth,truth)
      assert.equal(row.speed,speed)
      assert.equal(row.correct,row.text===truth)
      assert.ok(row.responseId&&!ids.has(row.responseId))
      ids.add(row.responseId)
      const id=view+'-'+seed
      const dir=roots[1]+'/grids/'
      const manifest=await read(dir+id+'.json')
      const content=[{type:'input_text',text:d.prompt}]
      for(const file of manifest.images){
        const bytes=await readFile('results/'+dir+file)
        content.push({type:'input_image',image_url:'data:image/jpeg;base64,'+bytes.toString('base64')})
      }
      const body=JSON.stringify({model:d.model,store:false,stream:true,input:[{role:'user',content}]})
      assert.equal(createHash('sha256').update(body).digest('hex'),row.sha256)
      answers.push('['+(row.valid?row.text:'Invalid')+']('+roots[i]+'/'+id+'.json)')
    }
    cases.push('| V'+v+' | '+[seed+1,speed,truth,...answers].join(' | ')+' |')
  }
}
assert.equal(ids.size,24)
lines.push(...cases,'','All 24 response IDs are distinct. The saved request hashes match the same image bytes and prompt with only the model changed. Each case is scored once by exact label match after trimming whitespace. These three repeated speeds cover S1, S3 and S0. S2 is absent, so the scores are descriptive.','')
await writeFile('results/astra-sol.md',lines.join('\n'))
console.log(lines.slice(4,18).join('\n'))
