import {laboratory} from '../../../tools/browser.mjs'
import fs from 'node:fs'
import {createHash} from 'node:crypto'
process.env.CHART='1'
const {code}=await import('./probe-render.mjs')
for(const id of ['07','17'])await laboratory(async page=>{
 const ws=JSON.parse(fs.readFileSync('phaseE3/e4b/test/base/'+id+'/worlds.json'))
 const [good,bad]=[ws.N3D1P0[0],ws.N3D1P0[id==='07'?6:1]]
 const data=[good,bad,...[0,1,2].map(i=>{const q=structuredClone(good);q.frames[4][i]=bad.frames[4][i];q.a[i]=bad.a[i];return q})]
 for(const mode of ['original','markers','far']){
  await page.goto('about:blank')
  const patch={original:'',markers:'m.cue.flat().forEach(o=>o.traverse(q=>{q.renderOrder=-10}))',far:'rig.limited.far=12;rig.limited.updateProjectionMatrix()',shadow:'m.cue.flat().forEach(o=>o.traverse(q=>q.castShadow=false))',depth:'m.cue.flat().forEach(o=>o.traverse(q=>q.renderOrder=10))',near:'rig.limited.near=.12;rig.limited.updateProjectionMatrix()',stable:'rig.limited.fov*=.96;rig.limited.updateProjectionMatrix()'}[mode]
  if(!code.includes('globalThis.probe'))throw Error('probe')
  await page.addScriptTag({content:code+';globalThis.probe=(m,rig)=>{'+patch+'}'})
  const out=await page.evaluate(([id,ws])=>{Trial.init(id);return Trial.capture(ws,4,true).map(q=>q.png)},[id,data])
  console.log(id,mode,out.map(b=>createHash('sha256').update(b).digest('hex').slice(0,7)).join(' '))
 }
})
