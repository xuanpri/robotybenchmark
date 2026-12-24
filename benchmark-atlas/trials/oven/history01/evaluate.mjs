import {laboratory,bundle} from '../../../tools/browser.mjs'
import {readFileSync,writeFileSync,mkdirSync} from 'node:fs'
import {spawn} from 'node:child_process'
import {createInterface} from 'node:readline'
import {createHash} from 'node:crypto'
import assert from 'node:assert/strict'
const hash=p=>createHash('sha256').update(readFileSync(p)).digest('hex')
const reference=readFileSync('../gold3/gold.png').toString('base64')
const js=await bundle('../trials/oven/history01/live.js','Live')
const frozen=readFileSync('policy.sha256','utf8').split(' ')[0]
assert.equal(hash('solver.py'),frozen)
const jobs=[]
for(const s of [0,1,2,3,4,5,6,7])for(const l of [1,2])for(const v of ['full','limited'])jobs.push({l,s,v})
const results=[]
await Promise.all(Array.from({length:3},()=>laboratory(async page=>{
 const proc=spawn(process.env.PY||'python3',['-I','solver.py'],{stdio:['pipe','pipe','inherit']})
 const lines=createInterface({input:proc.stdout})[Symbol.asyncIterator]()
 try{
 while(jobs.length){
  const {l,s,v}=jobs.shift(),id=l+'-'+s+'-'+v,dir='runs/'+id
  mkdirSync(dir,{recursive:true})
  await page.reload();await page.addScriptTag({content:js})
  let state=await page.evaluate(a=>Live.start(...a),[l,s,v]),previous=null
  const steps=[]
  while(state.status==='running'){
   const {t,image,legal}=state
   const packet={t,image,legal,previous,travel:3,...(t===0?{reference}:{})}
   writeFileSync(dir+'/'+t+'.png',Buffer.from(image,'base64'))
   proc.stdin.write(JSON.stringify(packet)+'\n')
   const d=JSON.parse((await lines.next()).value)
   assert(legal.includes(d.action));assert.equal(d.camera,v)
   assert.equal(Boolean(d.measured),v==='full'||t<=3)
   const after=await page.evaluate(a=>Live.act(a),d.action)
   steps.push({t,legal,previous,...d,end:after.t})
   previous=d.action;state=after
  }
  writeFileSync(dir+'/end.png',Buffer.from(state.image,'base64'))
  const row={id,l,s,v,policy:frozen,steps,outcome:state.status,end:state.t}
  writeFileSync(dir+'/trace.json',JSON.stringify(row,null,2))
  results.push(row);console.log(id,state.status,steps.at(-1).t,steps.at(-1).action)
  await page.evaluate(()=>Live.dispose())
 }
 }finally{proc.stdin.end()}
})))
assert.equal(hash('solver.py'),frozen)
assert.equal(results.length,32)
writeFileSync('results.json',JSON.stringify(results.sort((a,b)=>a.id.localeCompare(b.id)),null,2))
