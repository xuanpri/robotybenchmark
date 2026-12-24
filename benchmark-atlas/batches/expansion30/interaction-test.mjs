import assert from 'node:assert/strict'
import {readFileSync,writeFileSync} from 'node:fs'
import {oracle,replay} from './runner.js'
import {pickupKinds} from './rules.js'
import {pose,source,receiver,targetBase} from './interaction.js'
const levels=JSON.parse(readFileSync(new URL('design.json',import.meta.url)))
const distance=(a,b)=>Math.hypot(...a.map((x,i)=>x-b[i]))
for(const row of levels){
 const id=row['设计 ID']
 for(let seed=0;seed<8;seed++){
  const e=replay(id,seed,oracle(id,seed).plan),p=e.p
  assert.equal(e.state().outcome,'success')
  if(seed===0){
   const samples=[]
   for(let n=0;n<=e.state().t*4;n++){
    const t=n/4,f=pose(e,t)
    samples.push({t,base:f.base,wrist:f.hand,sites:[0,1].map(i=>targetBase(p,i,t)),
     loads:f.loads,held:f.state.held,basket:f.state.basket,stored:f.state.stored,delivered:f.state.delivered})
   }
   writeFileSync(new URL('evidence/'+id+'/object-trajectory.json',import.meta.url),JSON.stringify({id,seed,samples}))
  }
  if(pickupKinds.has(p.kind)){
   const report=JSON.parse(readFileSync(new URL('evidence/'+id+'/branches.json',import.meta.url)))
   const miss=report.worlds[seed].nodes.find(n=>n.path.at(-1)==='act'&&n.outcome==='failure')
   if(miss){const missWorld=replay(id,seed,miss.path);assert.equal(missWorld.state().held,null);assert.throws(()=>missWorld.step('deliver'),/terminal/)}
   const grip=e.history.find(r=>r.a==='act'),drop=e.history.at(-1),i=grip.after.held
   assert.equal(grip.after.outcome,'running');assert.equal(drop.a,'deliver');assert.equal(drop.after.delivered,i)
   const start=pose(e,grip.after.t),middle=pose(e,drop.before.t+1),final=pose(e,drop.after.t)
   assert(distance(start.loads[i],source(p,i,grip.after.t))<1e-7)
   assert(distance(middle.loads[i],middle.hand)<1e-7)
   assert(middle.loads[i][1]>(start.loads[i][1]+final.loads[i][1])/2+.7)
   assert(distance(final.loads[i],receiver(p,i,drop.after.t))<1e-7)
   assert(distance(final.loads[i],start.loads[i])>.35);assert(distance(final.hand,final.loads[i])>.5)
   const partial=replay(id,seed,e.history.slice(0,-1).map(r=>r.a));assert.deepEqual(partial.actions(),['deliver'])
  }else if(p.kind==='parcel'||p.kind==='crop'){
   for(const r of e.history.filter(r=>/^(store|send|pick|release|unload)/.test(r.a))){
    const i=/\d$/.test(r.a)?Number(r.a.at(-1)):(r.a==='release'?r.before.stored:r.before.basket)
    const end=pose(e,r.after.t).loads[i];assert(end)
    if(!r.a.startsWith('pick')&&!r.a.startsWith('store'))assert(distance(end,receiver(p,i,r.after.t))<1e-6)
   }
  }else if(p.kind==='domino'){
   const end=pose(e,e.state().t),lane=e.state().route??0
   assert(Math.abs(end.hand[0]-.95)<1e-8);assert(Math.abs(end.hand[2]-targetBase(p,lane,e.state().t)[2])<1e-8)
  }else if(['forklift','traffic','lift','ferry','walkway'].includes(p.kind)){
   const a=e.history.at(-1);assert(distance(pose(e,a.before.t).base,pose(e,a.after.t).base)>1)
  }
 }
 console.log(id,'8/8 interaction traces OK')
}
