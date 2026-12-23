import {kitchen,imageOf,visualAgent} from './scene'
import {episode,replay,oracle} from './kernel'
const digest=async im=>Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256',im.data)),b=>b.toString(16).padStart(2,'0')).join('')
function changed(a,b,eps=10){
 let n=0;for(let i=0;i<a.data.length;i+=4)if(Math.max(Math.abs(a.data[i]-b.data[i]),Math.abs(a.data[i+1]-b.data[i+1]),Math.abs(a.data[i+2]-b.data[i+2]))>eps)n++
 return n
}
export async function verify(level,report){
 const s=kitchen(level),members=report.pair.members,failures=[],rows=[],history=[],bank=[],witness=[]
 const check=(condition,check,where)=>{if(!condition)failures.push({check,where})}
 try{
  for(const w of report.worlds){
   const agent=visualAgent(episode(level,w.seed),s,'limited')
   const a=agent.observe(),b=agent.execute('observe').image,hashes=[await digest(a),await digest(b)]
   history.push({seed:w.seed,hashes,changed:changed(a,b)});bank.push([a,b])
  }
  const [i,j]=members
  check(Math.max(...[0,1].map(k=>changed(bank[i][k],bank[j][k])))>=16,'weak pair history',members)
  for(const seed of members){
   const agent=visualAgent(episode(level,seed),s,'limited')
   const h=[await digest(agent.observe()),await digest(agent.execute('observe').image)]
   const compatible=history.filter(v=>v.hashes.join('/')===h.join('/')).map(v=>v.seed)
   const plan=report.worlds[compatible[0]].wins.find(p=>compatible.every(n=>report.worlds[n].wins.some(q=>q.join('/')===p.join('/'))))
   let outcome=null
   if(plan)for(const action of plan.slice(1)){
    if(!agent.actions().includes(action))throw Error('Unavailable visual witness action')
    outcome=agent.execute(action).outcome
   }
   witness.push({seed,compatible,plan,outcome})
   check(outcome==='success'&&history[seed].changed>=16,'history witness',seed)
  }
  const maps=members.map(seed=>new Map(report.worlds[seed].nodes.map(n=>[n.prefix.join('/'),n])))
  const caches=members.map(()=>new Map())
  async function measure(seed,index,prefix){
   const e=replay(level,seed,prefix),state=e.sample(),key=JSON.stringify(state)
   if(caches[index].has(key))return caches[index].get(key)
   s.sync(state);const f=imageOf(s,'full'),l=imageOf(s,'limited')
   const m={full:await digest(f),limited:await digest(l),fullPx:changed(f,imageOf(s,'full',[0,1])),individual:[0,1].map(k=>changed(f,imageOf(s,'full',[k]))),limitedPx:changed(l,imageOf(s,'limited',[0,1]),0)}
   check(e.clock()===state.time,'camera advanced clock',prefix)
   caches[index].set(key,m);return m
  }
  for(const [key,a] of maps[0]){
   if(a.outcome!=='running')continue
   const b=maps[1].get(key);check(b?.outcome==='running'&&a.actions.join('/')===b.actions.join('/')&&a.t===b.t,'public action/clock leak',key)
   const m=[] // Fill in sequence because both eyes share one WebGL world.
   for(const [index,seed] of members.entries())m.push(await measure(seed,index,a.prefix))
   const hidden=a.prefix.includes('walk')
   for(const one of m){
    check(one.fullPx>=32&&one.individual.every(v=>v>=12),'unreadable Full target',key)
    check(hidden?one.limitedPx===0:one.limitedPx>=12,'Limited visibility',key)
   }
   if(hidden)check(m[0].limited===m[1].limited,'hidden paired image mismatch',key)
   rows.push({prefix:a.prefix,t:a.t,hidden,measurements:m})
  }
  const stationary=rows.filter(r=>r.hidden&&r.prefix.at(-1)==='wait')
  for(const r of stationary){
   const parent=rows.find(v=>v.prefix.join('/')===r.prefix.slice(0,-1).join('/'))
   if(!parent)throw Error('Missing predecessor')
   for(const [index,seed] of members.entries()){
    const e=replay(level,seed,parent.prefix);s.sync(e.sample());const before=imageOf(s,'full')
    e.step('wait');s.sync(e.sample());const diff=changed(before,imageOf(s,'full'))
    check(diff>=16,'no full change while waiting',[seed,r.prefix])
   }
  }
  check(rows.some(r=>r.hidden&&r.measurements[0].full!==r.measurements[1].full),'Full pair separation',members)
  check(report.pair.sharedFirst.length===0,'first choice overlap',members)
  check(!report.allSeedFixed.length&&!report.pair.sharedPlans.length,'shared fixed plan',members)
  const first=w=>w.wins.map(p=>{const at=p.findIndex(a=>a==='left'||a==='right');return {choice:p[at],tick:3+at-2,continuation:p.slice(at+1)}})
  const shortcuts={fixed:report.pair.sharedPlans,latestAtChoiceIdentical:rows.filter(r=>r.hidden&&!r.prefix.some(a=>a==='left'||a==='right')).every(r=>r.measurements[0].limited===r.measurements[1].limited),
   immediate:['left','right'].map(choice=>({choice,canSucceed:members.map(n=>report.worlds[n].wins.some(p=>p[2]===choice))})),
   waitAndReobserve:rows.filter(r=>r.hidden&&!r.prefix.some(a=>a==='left'||a==='right')).map(r=>({tick:r.t,pairIdentical:r.measurements[0].limited===r.measurements[1].limited}))}
  return {level,members,status:failures.length?'FAILED':'VISUAL_VALIDATED',history,witness,firstChoices:members.map(n=>first(report.worlds[n])),sharedFirst:report.pair.sharedFirst,shortcuts,stationaryTransitions:stationary.length,rows,failures}
 }finally{s.dispose()}
}
export function film(level){
 const e=oracle(level,0),s=kitchen(level)
 const c=document.createElement('canvas');c.width=1024;c.height=320;const ctx=c.getContext('2d'),frames=[]
 try{
  for(let i=0;i<=e.clock()*4;i++){
   const state=e.sample(i/4);s.sync(state)
   ctx.drawImage(s.render('full'),0,0);ctx.drawImage(s.render('limited'),512,0)
   frames.push({state,jpeg:c.toDataURL('image/jpeg',.94).split(',')[1]})
  }
  return {frames,commands:e.records,outcome:e.outcome()}
 }finally{s.dispose()}
}
