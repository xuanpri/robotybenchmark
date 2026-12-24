import {config,dir,items,read,version} from './config.mjs'
import {laboratory,root} from '../tools/browser.mjs'
import {writeFileSync,readFileSync,existsSync} from 'node:fs'
import {createRequire} from 'node:module'
import {createHash} from 'node:crypto'
const require=createRequire(new URL('../../temporal-gate/package.json',import.meta.url))
const hooks={
 'panorama-review/sensors.js':"body,scene,staticSet:fixed,groups:evidenceGroups.slice(0,targetCount).map(gs=>gs.flatMap(g=>{const m=[];g.traverse(o=>{if(o.isMesh)m.push(o)});return m})),",
 'batches/completion/scene.js':"body,scene,staticSet:ground,groups:env.signals.map(g=>{const m=[];g.traverse(o=>{if(o.isMesh)m.push(o)});return m}),",
 'batches/04-stall/scene.js':"body:actor,scene,staticSet,groups:pots.map(p=>{const m=[];p.liquid.traverse(o=>{if(o.isMesh)m.push(o)});return m}),",
 'batches/sets-v4/scene.js':"body,scene,staticSet:stage,groups:originals.map(ms=>ms.map(([m])=>m)),"
}
const js=(await require('esbuild').build({entryPoints:[root+'qa/measure.js'],bundle:true,write:false,globalName:'QA',format:'iife',target:'es2022',nodePaths:[root+'../temporal-gate/node_modules'],plugins:[{name:'audit-only',setup(b){
 b.onLoad({filter:/\.js$/},a=>{
 const inject=hooks[a.path.slice(root.length)]
 if(!inject)return
 const src=readFileSync(a.path,'utf8')
 if(!src.includes('return {sync,render,'))throw Error(a.path)
 return {contents:src.replace('return {sync,render,','return {sync,render,'+inject)}
 })
}}]})).outputFiles[0].text
const digest=createHash('sha256').update(js).digest('hex')
const tasks=items.filter(it=>process.argv.length===2||process.argv.slice(2).includes(it.id))
await Promise.all(Array.from({length:Math.min(tasks.length,+(process.env.WORKERS||4))},()=>laboratory(async(page,browser)=>{
 while(tasks.length){
  const {id}=tasks.shift(),f='raw/'+id+'.json'
  if(existsSync(new URL(f,dir))&&read(f).version===version&&read(f).digest===digest)continue
  const w=read('worlds/'+id+'.json')
  if(w.version!==version)throw Error('Run enum.sh')
  try{
   await page.reload();await page.addScriptTag({content:js})
   const plans=w.worlds.map(({seed,log,plan,nodes})=>({seed,log,plan,...(seed===0?{extra:['failure','timeout'].map(v=>nodes.find(x=>v==='timeout'?x.status===v:['collision','failure'].includes(x.status))?.path).filter(Boolean)}:{})}))
   const data=await page.evaluate(args=>QA.run(...args),[id,plans,config])
   writeFileSync(new URL(f,dir),JSON.stringify({version,digest,browser,id,...data}))
   console.log(id,data.timeline.length,data.samples.length)
  }catch(e){process.exitCode=1;console.log('ERROR',id,e.message.slice(0,420))}
 }
})))
