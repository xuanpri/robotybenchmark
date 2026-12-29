import {createRequire} from 'node:module'
import fs from 'node:fs'
import {root} from '../tools/browser.mjs'
const dep=createRequire(new URL('../../temporal-gate/package.json',import.meta.url))
const hooks={
 'panorama-review/sensors.js':'body,moving,fixed,plumes,trays,targets,movingObjects:moving.children,renderer:rend,',
 'batches/completion/scene.js':'body,link,env,ground,w,targets:env.signals,renderer,',
 'batches/04-stall/scene.js':'body:actor,link:arm,pots,staticSet,targets:pots.map(x=>x.liquid),renderer,',
 'batches/sets-v4/scene.js':'body,boom,wrist,props,stage,kind,innerCurtains,targets,renderer,'
}
export async function bundle(audit=false,candidate=false){
return (await dep('esbuild').build({entryPoints:[root+'native52/session.js'],nodePaths:[root+'../temporal-gate/node_modules'],format:'iife',globalName:'Trial',target:'es2022',bundle:true,write:false,plugins:[{name:'native-inspect',setup(b){b.onLoad({filter:/\.js(on)?$/},arg=>{
 const p=arg.path.slice(root.length),inject=hooks[p]
 if(candidate==='tune'&&p==='native52/full-camera.json')return {contents:fs.readFileSync(root+'native52/tune.json','utf8'),loader:'json'}
 if(candidate==='tune'&&p==='native52/variables.js')return {contents:fs.readFileSync(root+'native52/tune.js','utf8')}
 if((candidate==='before'||candidate===true)&&p==='native52/full-camera.json')return {contents:'{}',loader:'json'}
 if(candidate==='before'&&p==='native52/variables.js')return {contents:fs.readFileSync(root+'native52/unmodified.js','utf8')}
 if(candidate==="last"&&p==="native52/full-camera.json")return {contents:fs.readFileSync(root+"native52/phaseA/last.json","utf8"),loader:"json"}
 if(candidate==="last"&&p==="native52/variables.js")return {contents:fs.readFileSync(root+"native52/last.js","utf8")}
 if(candidate==="detail"&&p==="native52/full-camera.json")return {contents:fs.readFileSync(root+"native52/phaseA/detail.json","utf8"),loader:"json"}
 if(candidate==="detail"&&p==="native52/variables.js")return {contents:fs.readFileSync(root+"native52/detail.js","utf8")}
 if(candidate==="fine"&&p==="native52/full-camera.json")return {contents:fs.readFileSync(root+"native52/phaseA/refined.json","utf8"),loader:"json"}
 if(candidate==="fine"&&p==="native52/variables.js")return {contents:fs.readFileSync(root+"native52/refined.js","utf8")}
 if(candidate==="camera"&&p==="native52/full-camera.json")return {contents:fs.readFileSync(root+"native52/phaseA/views.json","utf8"),loader:"json"}
 if(candidate==="camera"&&p==="native52/variables.js")return {contents:fs.readFileSync(root+"native52/phaseA/variant.js","utf8")}
 if(candidate&&p==="native52/variables.js")return {contents:fs.readFileSync(root+"native52/phaseA/candidate.js","utf8")}
 if(audit&&p==="native52/session.js")return {contents:fs.readFileSync(arg.path,"utf8")+"\n"+fs.readFileSync(root+"native52/phaseA/probe.js","utf8")+(audit==="inspect"?fs.readFileSync(root+"native52/phaseA/trace.js","utf8"):"")}
 if(!inject&&p!=='collection/app.js'&&p!=='batches/completion/environments.js')return
 let src=fs.readFileSync(arg.path,'utf8')
 if(p==='batches/sets-v4/scene.js')src=src.replace(' bake(stage)',audit==='inspect'?' stage.updateMatrixWorld(true)':" if(['traffic','walkway','domino','lift','bottle','curtain'].includes(kind))stage.parts=stage.clone();bake(stage)")
 if(p==='collection/app.js'){
  src=src.slice(0,src.indexOf('function copy('))+'\nexport function original(id){return load(items.find(i=>i.id===id),0,false)}'
  src=src.replace('t=>s.pair(e.sample(t))','t=>s.sync(e.sample(t))').replaceAll('return drawEyes(s)','return')
 }else if(p==='batches/completion/environments.js'){
  src=src.replace('const each=fn=>lanes.forEach(i=>fn(i,laneX(i),workZ))','const fixtures=[],each=fn=>lanes.forEach(i=>{const start=p.children.length;fn(i,laneX(i),workZ);fixtures[i]=p.children.slice(start).filter(x=>!signals.includes(x))})')
    .replace('return {ports,signals,update','return {ports,signals,fixtures,update')
 }else{
  if(!src.includes('return {sync,render,'))throw Error(p)
  src=src.replace('return {sync,render,','globalThis.nativeRig={scene,full,limited,sync,render,'+inject+'};return {sync,render,')
  if(p==='batches/completion/scene.js')src=src.replace("r.sync(t);return [r.render('full'),r.render('limited')]","r.sync(t)")
 }
 return {contents:src}
})}}]})).outputFiles[0].text}
