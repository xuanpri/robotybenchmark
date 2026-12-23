import assert from 'node:assert/strict'
import {readFileSync,writeFileSync,mkdirSync} from 'node:fs'
import {catalog,world,open,plan,seeds} from '../src/tasks.js'
import {resolve,sep} from 'node:path'
import {fileURLToPath} from 'node:url'
const out=process.argv[2]?resolve(process.argv[2],'levels')+sep:fileURLToPath(new URL('../evidence/levels/',import.meta.url))
const summary=[],eq=(a,b)=>JSON.stringify(a)===JSON.stringify(b)
function replay(w,op,sensor='partial'){
 const ep=open(w,sensor),packets=[ep.agent.observe()],steps=[]
 while(packets.at(-1).outcome==='running'){
   const t=packets.at(-1).tick
   const s=ep.agent.execute({id:op?.[0]===t?'act'+op[1]:'wait'});assert.ok(s.accepted)
   steps.push(s);packets.push(s.packet)
 }
 return {packets,steps,outcome:packets.at(-1).outcome}
}
const collection=JSON.parse(readFileSync(new URL('../config/collection.json',import.meta.url)))
assert.equal(collection.version,1)
assert.deepEqual(collection.seedBank,seeds)
assert.equal(new Set(collection.templates).size,collection.templates.length)
for(const id of collection.templates)for(const level of collection.levels){
 const item=catalog.find(item=>item.id===id)
 assert.ok(item,'Unknown template '+id)
 const banks=seeds.map(seed=>{
   const w=world(item.id,level,seed),c=w.config
   const passive=replay(w),full=replay(w,null,'full'),start=passive.packets.findIndex(p=>p.tick===c.cutoff)
   assert.ok(start>=0)
   const history=passive.packets.slice(0,start),reduced=passive.packets.slice(start)
   const successes=[],branches=[]
   for(const pkt of reduced.filter(p=>p.outcome==='running'))for(let k=0;k<c.span.length;k++){
     const ep=replay(w,[pkt.tick,k]);const terminal=ep.packets.at(-1)
     branches.push([pkt.tick,k,ep.outcome,terminal.tick])
     if(ep.outcome==='success')successes.push([pkt.tick,k])
     const truth=open(w,'full')
     while(truth.agent.observe().tick<pkt.tick)truth.agent.execute({id:'wait'})
     truth.agent.execute({id:'act'+k})
     // Same autonomous state as a fresh passive episode at every reached endpoint.
     const end=truth.inspect().state
     assert.deepEqual(end.world,world(item.id,level,seed).sample(end.tick))
     assert.equal(truth.agent.observe().outcome,ep.outcome)
   }
   assert.deepEqual(plan(w),successes)
   assert.deepEqual(replay(world(item.id,level,seed),successes[0]),replay(w,successes[0]))
   assert.ok(reduced.every(p=>eq(p.observation,{signal:null})))
   return {c,history,reduced,receipts:passive.steps.slice(start),successes,branches,full:full.packets}
 })
 const rows=banks.map((b,i)=>{
   const peers=banks.filter(c=>eq(c.history,b.history))
   const witness=b.successes.find(op=>peers.every(c=>c.successes.some(x=>eq(x,op))))??null
   const replayWorld=world(item.id,level,i),oracle=b.successes[0]??null
   return {config:b.c,successful:b.successes,branches:b.branches,visible:b.history,full:b.full,oracle,
     oracleOutcome:oracle?replay(replayWorld,oracle).outcome:null,witness,
     witnessOutcome:witness?replay(replayWorld,witness).outcome:null}
 })
 const candidates=[]
 for(let i=0;i<8;i++)for(let j=i+1;j<8;j++){
  const a=banks[i],b=banks[j],reasons=[]
  if(!a.successes.length||!b.successes.length)reasons.push('UNSOLVABLE')
  if(!rows[i].witness||!rows[j].witness)reasons.push('NO_HISTORY_WITNESS')
  if(eq(a.history,b.history))reasons.push('HISTORY_IDENTICAL')
  const firstDifferent=a.reduced.findIndex((p,k)=>!eq(p,b.reduced[k])||k>0&&!eq(a.receipts[k-1],b.receipts[k-1]))
  const diffTick=firstDifferent<0?Infinity:a.reduced[firstDifferent].tick
  const shared=a.successes.filter(op=>op[0]<diffTick&&b.successes.some(x=>eq(x,op)))
  const adaptive=a.successes.some(op=>op[0]>=diffTick)&&b.successes.some(op=>op[0]>=diffTick)
  if(shared.length||adaptive)reasons.push('SHARED_POLICY')
  if(!eq(a.reduced[0],b.reduced[0]))reasons.push('LATEST_DIFFERENT')
  if([a,b].some(c=>c.successes.some(([,k])=>!c.branches.some(([t,branch,outcome])=>
    branch===k&&t+c.c.span[k]<=c.c.deadline&&outcome!=='success'))))reasons.push('TIMING_INSENSITIVE')
  if([a,b].some(c=>new Set(c.full.filter(p=>p.tick>=c.c.cutoff&&p.outcome==='running').map(p=>JSON.stringify(p.observation))).size<2))reasons.push('STATIC_HIDDEN_STATE')
  candidates.push({members:[i,j],reasons,shared,adaptive,firstDifferent:Number.isFinite(diffTick)?diffTick:null})
 }
 const cert=candidates.find(pair=>!pair.reasons.length)
 const selected=cert?.members[0]??rows.findIndex(r=>r.oracle)
 const index=selected<0?0:selected,oracle=rows[index].oracle
 const dir=out+item.id+'-'+level+'/';mkdirSync(dir,{recursive:true})
 const status=cert?'HEADLESS_VALIDATED':'INTERACTIVE'
 const report={version:1,id:item.id,level,status,seed:index,oracle,certificate:cert??null,rows,candidates}
 writeFileSync(dir+'validation.json',JSON.stringify(report))
 writeFileSync(dir+'oracle.json',JSON.stringify(replay(world(item.id,level,index),oracle)))
 const short={id:item.id,level,status,seed:index,oracle,oracleOutcome:rows[index].oracleOutcome,
  certificate:cert?.members??null,branches:rows.reduce((n,r)=>n+r.branches.length,0),wins:rows.filter(r=>r.oracle).length}
 summary.push(short);console.log(JSON.stringify(short))
}
writeFileSync(out+'../levels.json',JSON.stringify(summary,null,2))
