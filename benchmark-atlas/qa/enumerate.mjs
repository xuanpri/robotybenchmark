import {config,items,read,version,dir} from './config.mjs'
import {open} from './adapter.js'
import {writeFileSync} from 'node:fs'
import assert from 'node:assert/strict'
const design=read('../collection/design.json'),registry=read('../style-review/logic/oracles.json')
for(const {id,goal,name} of items){
 const row=design.find(x=>x['设计 ID']===id)
 assert.equal(row['任务'],name);assert.equal(row['Agent 必须做的决定'],goal)
 const commands={},worlds=[],kind=open(id,0).kind
 for(const seed of config.seeds){
  const make=path=>{const r=open(id,seed);for(const a of path)r.step(a);return r}
  const r=make([]),plan=r.plan(),nodes=[],wins=[],receipts=[]
  const trace=p=>{const g=make([]);return p.map(a=>{const t=g.clock(),legal=g.actions();g.step(a);return [t,a,g.clock(),g.status(),legal]})}
  const log=trace(plan)
  assert.deepEqual(log,trace(plan))
  const matches=JSON.stringify(log.map(([t,a])=>[t,a]))===JSON.stringify(registry[id][seed].plan.map(([t,a])=>[t,a]))
  function visit(path){
   const u=make(path),t=u.clock(),legal=u.actions(),status=u.status()
   const node={path,t,status,legal}
   nodes.push(node)
   if(status==='success')wins.push(path)
   assert.equal(!!legal.length,status==='running')
   for(const a of legal){
    const c=commands[a]??={name:u.name(a),elapsed:[],timeouts:[]}
    const v=visit([...path,a]),dt=v.t-t
    assert.ok(dt>0)
    const d=v.status==='timeout'?c.timeouts:c.elapsed
    if(!d.includes(dt))d.push(dt)
   }
   return node
  }
  visit([])
  const invalid=make([])
  const rejected=!invalid.e.step(kind==='legacy'?'execute0':'wait').accepted&&invalid.clock()===0
  worlds.push({seed,plan,log,matches,rejected,status:make(plan).status(),wins,nodes})
 }
 writeFileSync(new URL('worlds/'+id+'.json',dir),JSON.stringify({id,version,kind,row,commands,worlds}))
 console.log(id,worlds.reduce((s,w)=>s+w.nodes.length,0))
}
