import {laboratory} from '../../../tools/browser.mjs'
import fs from 'node:fs'
process.env.CHART='1'
const {code}=await import('./render.mjs')
const root=process.env.RGB
// Revisit large image residuals with a coarse search over the full visible dye path.
// Keep the same photometric loss, actual paired camera and timing. No world labels.
const todo=fs.readdirSync(root).filter(s=>s.startsWith('52-')&&s.endsWith('.input')).map(s=>s.split('.')[0])
await Promise.all(Array.from({length:Math.min(4,todo.length)},()=>laboratory(async page=>{
 while(todo.length){
  const name=todo.shift(),[sid,n,j]=name.split('-')
  const path=root+'/'+name
  const requests=JSON.parse(fs.readFileSync(path+'.input'))
  const out=JSON.parse(fs.readFileSync(path+'.out'))
  const gaps=out.map((q,i)=>q.loss>1200?i:-1).filter(i=>i>=0)
  if(gaps.length){
   await page.goto('about:blank');await page.addScriptTag({content:code})
   await page.evaluate(([s,n,j])=>{Trial.init(s);Trial.precise(+n,+j)},[sid,n,j])
   for(const i of gaps){
    const req=requests[i]
    req.start=out[i].x
    req.alt=req.start.map(()=>Array.from({length:71},(_,k)=>-.12+.01*k))
    const revised=await page.evaluate(q=>align(q),req)
    console.log(name,i,out[i].loss,revised.loss)
    if(revised.loss<out[i].loss)out[i]=revised
   }
  }
  fs.writeFileSync(path+'.wide',JSON.stringify(out))
 }
})))
