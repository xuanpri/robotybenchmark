import {laboratory} from '../../tools/browser.mjs'
import fs from 'node:fs'
process.chdir(new URL('..',import.meta.url).pathname)
const url=new URL('../bundle.mjs',import.meta.url)
const src=fs.readFileSync(url,'utf8').replace("'../tools/browser.mjs'",JSON.stringify(new URL('../../tools/browser.mjs',import.meta.url).href)).replaceAll('import.meta.url',JSON.stringify(url.href)).replace('root+"native52/phaseA/probe.js"','root+"native52/phaseC/fine.js"')
const {bundle}=await import('data:text/javascript;base64,'+Buffer.from(src).toString('base64'))
const code=await bundle(true)
import {execFileSync} from 'node:child_process'
const todo=process.argv.slice(2).flatMap(s=>[s+'2',s+'3'])
await Promise.all(Array.from({length:Math.min(6,todo.length)},()=>laboratory(async p=>{
 while(todo.length){
 const name=todo.shift(),path='phaseC/fine/'+name,cfg=JSON.parse(fs.readFileSync(path+'.json'))
 for(const v of cfg.s===1?[0,1]:[0]){
  const file=path+'-'+v+'.bin'
  if(fs.existsSync(file))continue
  await p.goto('about:blank');await p.addScriptTag({content:code})
  await p.evaluate(([name,cfg,v])=>{Trial.init(name.slice(0,2));Trial.fine(cfg,v)},[name,cfg,v])
  fs.writeFileSync(file+'.tmp','')
  for(let k=0;k<=cfg.count;k+=40){
    const bytes=await p.evaluate(([a,b])=>batch(a,b),[k,Math.min(k+40,cfg.count+1)])
    fs.appendFileSync(file+'.tmp',Buffer.from(bytes,'base64'))
  }
  fs.renameSync(file+'.tmp',file)
 }
 execFileSync(process.env.HOME+'/miniconda3/envs/opsd/bin/python',['phaseC/fine.py',name])
 console.log(name,new Date())
 }
})))
