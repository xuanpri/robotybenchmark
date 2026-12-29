import {laboratory} from '../../tools/browser.mjs'
import {bundle} from '../bundle.mjs'
import fs from 'node:fs'
import {createHash} from 'node:crypto'
process.chdir(new URL('.',import.meta.url).pathname)
const pairs=JSON.parse(fs.readFileSync('pairs.json')),code=await bundle(true)
await laboratory(async page=>{
 for(const [sid,p] of Object.entries(pairs)){
  for(const side of ['left','right']){
   const w=p[side];w.sha=[]
   for(let j=0;j<5;j++){
    await page.goto('about:blank');await page.addScriptTag({content:code})
    const b64=await page.evaluate(([sid,w,j])=>{Trial.init(sid);return Trial.series([w],j)[0].png},[sid,w,j])
    const raw=Buffer.from(b64,'base64')
    fs.mkdirSync('aliases/'+sid,{recursive:true})
    fs.writeFileSync('aliases/'+sid+'/'+side+j+'.png',raw)
    w.sha.push(createHash('sha256').update(raw).digest('hex'))
   }
  }
  p.identical=p.left.sha.every((v,i)=>p.right.sha[i]===v)
  console.log(sid,p.identical,p.disjoint)
  fs.writeFileSync('verified.json',JSON.stringify(Object.fromEntries(Object.entries(pairs).filter(([i,x])=>x.identical!=null))))
 }
})
