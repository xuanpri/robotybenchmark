import {laboratory} from '../../tools/browser.mjs'
import fs from 'node:fs'
process.chdir(new URL('..',import.meta.url).pathname)
const url=new URL('../bundle.mjs',import.meta.url)
const src=fs.readFileSync(url,'utf8').replace("'../tools/browser.mjs'",JSON.stringify(new URL('../../tools/browser.mjs',import.meta.url).href)).replaceAll('import.meta.url',JSON.stringify(url.href)).replace('fs.readFileSync(root+"native52/phaseA/probe.js","utf8")','fs.readFileSync(root+"native52/phaseA/probe.js","utf8")+"\\n"+fs.readFileSync(root+"native52/phaseD/cameras.js","utf8")+"\\n"+fs.readFileSync(root+"native52/phaseE1/lens.js","utf8")+"\\n"+fs.readFileSync(root+"native52/phaseE1/chart.js","utf8")')
const {bundle}=await import('data:text/javascript;base64,'+Buffer.from(src).toString('base64'))
const code=await bundle(true)
const dir='phaseE1/fine/'
const todo=process.argv.slice(2)
await Promise.all(Array.from({length:Math.min(6,todo.length)},()=>laboratory(async page=>{
 while(todo.length){
  const name=todo.shift(),base=dir+name
  const cfg=JSON.parse(fs.readFileSync(base+'.json')),dest=base+'.bin'
  if(fs.existsSync(dest))continue
  await page.goto('about:blank');await page.addScriptTag({content:code})
  await page.evaluate(([name,idx])=>{Trial.init(name.slice(0,2));Trial.probe(+name[2],idx)},[name,cfg.idx])
  fs.writeFileSync(dest+'.tmp','')
  for(let k=0;k<cfg.q.length;k+=42){
   const bytes=await page.evaluate(a=>scan(a),cfg.q.slice(k,k+42))
   fs.appendFileSync(dest+'.tmp',Buffer.from(bytes,'base64'))
  }
  fs.renameSync(dest+'.tmp',dest)
  console.log(name,cfg.q.length,new Date())
 }
})))
