import {readFileSync,writeFileSync} from 'node:fs'
import assert from 'node:assert/strict'
import {session as first} from '../../batches/completion/runner.js'
import {session as second} from '../../batches/places-v6/runner.js'
import {sustainedOpening} from '../../batches/sets-v4/shutters.js'
const masks=d=>d.rows.map(({full,limited,fullProcess,limitedProcess})=>({full,limited,fullProcess,limitedProcess}))
const dir='style-review/gaps/',read=f=>JSON.parse(readFileSync(f))
const out={}
for(const n of ['15','19','39','52']){
 const id=n+'-L2',run=['15','19'].includes(n)?first:second
 const control=read(dir+n+'-L1-0.json'),base=read('style-review/logic/final/'+n+'-L1.json')
 assert.deepEqual(control.plan,base.plan)
 const changed=control.rows.filter((r,j)=>JSON.stringify(r)!==JSON.stringify(base.rows[j])).length
 assert.deepEqual(masks(control),masks(base))
 console.log(n+'-L1: unchanged mask counts. Other inter-frame differences vs historical probe:',changed)
 const seeds=[],records=[]
 for(let seed=0;seed<8;seed++){
  const audit=read(dir+id+'-'+seed+'.json'),rows=audit.rows
  const wins=[],nodes=[]
  function visit(path){
   const e=run(id,seed)
   for(const a of path)assert.ok(e.step(a).accepted)
   const s=e.state(),status=s.status??s.outcome
   const node={path,status,t:s.t}
   if(s.sample)node.sample=s.sample
   if(n==='39'&&path.at(-1)==='act'&&status!=='timeout')node.window=sustainedOpening(e.p,s.route,s.t-1,s.t)
   if(s.events?.length)node.events=s.events
   nodes.push(node)
   if(status==='success')wins.push(path)
   for(const a of e.actions())visit([...path,a])
  }
  visit([])
  assert(wins.some(p=>p.join()===audit.plan.map(h=>h.action).join()))
  const moves=[...new Set(wins.map(p=>p.find(a=>!['observe','prepare','wait'].includes(a))))]
  if(n!=='15')assert.deepEqual(moves,[n==='19'?(seed%2?'right':'left'):'route'+seed%2])
  if(n==='19')for(const v of nodes.filter(v=>v.status==='success')){
   const [first,last]=v.events
   assert(first.ok&&last.ok&&first.lane!==last.lane&&last.end-first.end>=3&&v.t-last.end===4)
  }
  const work=(audit.plan.find(h=>h.action==='act')?.start*4)||audit.decision
  const seen=r=>[...r.limited,...(r.limitedProcess??[])].some(Boolean)
  const blind=rows.findIndex(r=>r.k>4&&!seen(r))
  const metrics={seed,nodes:nodes.length,wins:wins.length,moves,frames:rows.length,early:Math.min(...rows[0].limited,...rows[4].limited),signal:rows[4].limitedSignal,
   minFull:Math.min(...rows.flatMap(r=>r.full)),minSum:Math.min(...rows.map(r=>r.full.reduce((a,b)=>a+b))),minProcess:Math.min(...rows.flatMap(r=>r.fullProcess??r.full)),
   blind,work,boundary:audit.boundary,returns:rows.filter(r=>r.k>=blind&&r.k<=work&&seen(r)).map(r=>r.k)}
  assert(blind>=5&&blind<=audit.decision)
  seeds.push(metrics);records.push({seed,nodes})
  if(metrics.early<12||Math.min(...metrics.signal)<16||metrics.minFull<12||metrics.minProcess<12||metrics.minSum<32||metrics.boundary||blind<5||blind>audit.decision||metrics.returns.length)console.log('REVIEW',metrics)
 }
 const common=records.map(({nodes})=>new Set(nodes.filter(v=>v.status==='success').map(v=>v.path.join('/')))).reduce((a,b)=>new Set([...a].filter(v=>b.has(v))))
 out[id]={seeds,common:[...common],prefixes:seeds.reduce((a,s)=>a+s.nodes,0),frames:seeds.reduce((a,s)=>a+s.frames,0)}
 console.log(id,out[id].prefixes,out[id].frames,seeds.map(x=>x.moves.join('+')).join(' '),'common:',[...common])
 if(n==='39'){
  const counterexample=records[0].nodes.find(v=>v.status==='failure'&&v.window?.outer&&!v.window.inner)
  assert.ok(counterexample);out[id].rejected=counterexample
 }
 if(n==='52'){
  const sample=(t,r)=>records[0].nodes.find(v=>v.t===t&&v.path.at(-1)==='act'&&v.path.includes(r))
  const a=sample(6,'route0'),b=sample(6,'route1'),c=sample(7,'route0')
  assert(a.sample.match&&!b.sample.match&&!c.sample.match)
  out[id].examples=[a,b,c]
 }
 writeFileSync(dir+id+'-branches.json',JSON.stringify(records))
}
writeFileSync(dir+'results.json',JSON.stringify(out,null,2))
for(const {seeds} of Object.values(out))for(const s of seeds){
 assert(s.early>=12&&Math.min(...s.signal)>=16&&s.minFull>=12&&s.minProcess>=12&&s.minSum>=32)
 assert(s.blind>=5&&s.blind<=s.work&&!s.boundary&&!s.returns.length)
}
