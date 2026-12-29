import {laboratory} from '../../../tools/browser.mjs'
import fs from 'node:fs'
import {createHash} from 'node:crypto'
process.env.CHART='1'
const {code}=await import('./probe-render.mjs')
for(const id of ['07','17'])await laboratory(async page=>{
 const ws=JSON.parse(fs.readFileSync('phaseE3/e4b/test/base/'+id+'/worlds.json'))
 const data=ws.N3D1P0
 for(const mode of ['original','shadow','depth','near','stable']){
  await page.goto('about:blank')
  const patch={original:'',shadow:'m.cue.flat().forEach(o=>o.traverse(q=>q.castShadow=false))',depth:'m.cue.flat().forEach(o=>o.traverse(q=>q.renderOrder=10))',near:'rig.limited.near=.12;rig.limited.updateProjectionMatrix()',stable:'rig.limited.fov*=.96;rig.limited.updateProjectionMatrix()'}[mode]
  if(!code.includes('globalThis.probe'))throw Error('probe')
  await page.addScriptTag({content:code+';globalThis.probe=(m,rig)=>{'+patch+'}'})
  const out=await page.evaluate(([id,ws])=>{Trial.init(id);return Trial.capture(ws,4,true).map(q=>q.png)},[id,data])
  console.log(id,mode,out.map(b=>createHash('sha256').update(b).digest('hex').slice(0,7)).join(' '))
 }
})
