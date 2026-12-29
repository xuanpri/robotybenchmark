import {bundle} from '../bundle.mjs'
import {laboratory} from '../../tools/browser.mjs'
import fs from 'node:fs'
process.chdir(new URL('..',import.meta.url).pathname)
const js=await bundle('inspect','tune'),read=x=>JSON.parse(fs.readFileSync(x))
await laboratory(async p=>{
 for(const a of process.argv.slice(2)){
  const [id,k='0',j='2',i='0',b='0']=a.split(','),w=read('worlds/'+id+'.json')['N3D1P'+b][i]
  await p.goto('about:blank');await p.addScriptTag({content:js});await p.evaluate(id=>Trial.init(id),id)
  console.log(a,JSON.stringify(await p.evaluate(([w,j,k])=>Trial.trace(w,j,k),[w,+j,+k])))
 }
})
