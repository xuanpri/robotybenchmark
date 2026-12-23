import {readFileSync,readdirSync,writeFileSync,existsSync,mkdirSync} from 'node:fs'
import {resolve,sep} from 'node:path'
import {gunzipSync} from 'node:zlib'
import {createHash} from 'node:crypto'
import {bundle,laboratory,root} from './browser.mjs'
const split=process.argv[2],dir=root+'../benchmark-stage2/evidence/pilot/',out=resolve(process.argv[3]??root+'evidence/calibration')+sep
if(!['dev','freeze','frozen'].includes(split))throw Error('select dev, freeze or frozen')
mkdirSync(out,{recursive:true})
if(split==='dev'&&(existsSync(out+'dev.json')||existsSync(out+'lock.json')))throw Error('Existing calibration evidence; supply a fresh output directory')
const read=p=>JSON.parse(readFileSync(p)),hash=b=>createHash('sha256').update(b).digest('hex')
const code=await bundle('certify.js','Cert'),digest=hash(code)
if(split==='freeze'){
 if(read(out+'dev.json').digest!==digest)throw Error('Development evidence differs from protocol')
 if(existsSync(out+'lock.json'))throw Error('Already frozen')
 writeFileSync(out+'lock.json',JSON.stringify({digest,devEvidence:hash(readFileSync(out+'dev.json'))},null,2));process.exit()
}
if(split==='frozen'&&(read(out+'lock.json').digest!==digest||read(out+'lock.json').devEvidence!==hash(readFileSync(out+'dev.json'))||existsSync(out+'frozen.json')))throw Error('Frozen protocol mismatch or existing measurement')
const plans=read(dir+'visual-plan.json').plans
await laboratory(async(page,browser)=>{
 await page.addScriptTag({content:code});await page.evaluate(()=>window.check=Cert.lab())
 const pairs=[]
 for(const file of readdirSync(dir+'accepted').sort()){
  const m=read(dir+'accepted/'+file),{pairId,context,split:part}=m.pair
  if(part!==split)continue
  const template=context.template,mirror=context.layout==='westbound'
  const members=template==='gate'?plans.find(p=>p.pairId===pairId).members.map(rows=>rows.map(r=>({tick:r.tick,ratio:r.gate.openRatio,opaque:r.view.glass!=='TRANSPARENT',progress:r.view.gateProgress}))):
    JSON.parse(gunzipSync(readFileSync(dir+m.replayFile))).map(a=>{
      return a.full.packets.map(p=>{
        const obs=p.observation,reflect=([x,z])=>[mirror?9-x:x,z]
        return {tick:p.tick,state:{player:reflect(obs.player),robot:{...obs.robot,pos:reflect(obs.robot.pos)}}}
      })
    })
  const r=await page.evaluate(v=>window.check(v),{template,mirror,split,pairId,members,cutoff:m.recipe.observation.duration_ticks})
  pairs.push(r);console.log(template,r.status,r.reasons)
 }
 writeFileSync(out+split+'.json',JSON.stringify({digest,browser,pairs}))
})
