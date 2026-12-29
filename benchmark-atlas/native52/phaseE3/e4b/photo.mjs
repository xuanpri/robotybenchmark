import {laboratory} from '../../../tools/browser.mjs'
import fs from 'node:fs'
process.env.CHART='1'
const {code}=await import('./render.mjs')
const root=process.env.RGB
const todo=fs.readdirSync(root).filter(s=>s.endsWith('.input')).map(s=>s.split('.')[0])
await Promise.all(Array.from({length:Math.min(7,todo.length)},()=>laboratory(async page=>{
 while(todo.length){
  const name=todo.shift(),[sid,n,j]=name.split('-')
  const path=root+'/'+name
  if(fs.existsSync(path+'.out')) continue
  const requests=JSON.parse(fs.readFileSync(path+'.input'))
  await page.goto('about:blank');await page.addScriptTag({content:code})
  await page.evaluate(([s,n,j])=>{Trial.init(s);Trial.optimize(+n,+j)},[sid,n,j])
  const out=[]
  for(const request of requests)out.push(await page.evaluate(q=>align(q),request))
  fs.writeFileSync(path+'.out',JSON.stringify(out))
  console.log(name,requests.length,Date.now())
 }
})))
