import {createEpisode} from '../../../benchmark-stage1/src/runner'
export const levels=[1,2],seeds=[0,1,2,3,4,5,6,7]
export const duration={observe:1,walk:2,wait:1,left:2,right:2,plate:1}
export const labels={observe:'观察双锅',walk:'走向装盘台',wait:'等待 / 再观察',left:'取左锅',right:'取右锅',plate:'两份同时装盘'}
const deadline=12
export function episode(level,seed){
 if(!levels.includes(level)||!seeds.includes(seed))throw RangeError('Unknown development world')
 const group=seed>>1,fast=[2,2.05,1.95,2.10][group],slow=[1,1.03,.99,1.04][group]
 const rates=seed%2?[slow,fast]:[fast,slow],records=[],off=[null,null]
 let t=0,phase='start',outcome='running'
 function heat(i,time,removed){
  const onHob=removed===null?time:Math.min(time,removed)
  return 4+rates[i]*(onHob-1)-(level===2&&removed!==null?.4*Math.max(0,time-removed):0)
 }
 function legal(){
  if(outcome!=='running')return []
  if(phase==='start')return ['observe']
  if(phase==='observed')return ['walk']
  const remaining=['left','right'].filter((_,i)=>off[i]===null)
  return ['wait',...(remaining.length?remaining:['plate'])]
 }
 const run=createEpisode({tickUs:1000000,deadlineTick:deadline,actions:Object.entries(duration).map(([id,durationTicks])=>({id,durationTicks})),open:()=>({
  read:()=>({observation:{},view:{}}),inspect:()=>({off:[...off],phase}),readLegacyTrace:()=>[],accepts:id=>legal().includes(id),
  advance(id,n,end){
   const start=t,side=['left','right'].indexOf(id),reached=end===start+n
   if(side>=0&&end>=start+1)off[side]=start+1
   if(id==='walk')phase='pass'
   if(id==='observe')phase='observed'
   const complete=reached&&off.every(x=>x!==null)&&(level===1||id==='plate')
   t=end
   if(complete){
    const [lo,hi]=level===1?[8.8,10.4]:[7.6,8.2]
    outcome=off.every((r,i)=>{const q=heat(i,t,r);return q>=lo-1e-8&&q<=hi+1e-8})?'success':'failure'
   }else if(t===deadline)outcome='timeout'
   records.push({id,start,end,outcome})
   const kind=outcome==='failure'?'physical_failure':outcome
   return {tick:t,outcome,samples:[],events:outcome==='running'?[]:[{tick:t,kind,name:outcome}]}
  }
 })},'partial')
 function sample(time=t){
  if(time<0||time>t)throw RangeError('Outside executed interval')
  const walk=records.find(r=>r.id==='walk')
  const progress=(r)=>r?Math.max(0,Math.min(1,(time-r.start)/duration[r.id])):0
  const atPass=progress(walk)
  function path(points,f){
   const lengths=points.slice(1).map((v,i)=>Math.hypot(...v.map((n,j)=>n-points[i][j])))
   let d=f*lengths.reduce((a,b)=>a+b,0)
   for(let i=0;i<lengths.length;i++){if(lengths[i]&&d<=lengths[i])return points[i].map((n,j)=>n+(points[i+1][j]-n)*d/lengths[i]);d-=lengths[i]}
   return points.at(-1)
  }
  let actor=path([[0,0,-1.48],[-2.63,0,-1.48],[-2.63,0,1.04],[0,0,1.16]],atPass)
  const pots=[-1,1].map(sign=>({x:sign*.97,y:1.25,z:.15}))
  let hand=null
  for(const r of records){
   if(time<=r.start&&r.start>0)break
   if(r.id==='left'||r.id==='right'){
    const i=Number(r.id==='right'),sign=i?1:-1,p=progress(r),pot=pots[i]
    const grip=[pot.x,1.49,.85],lift=[pot.x,1.69,.85],drop=[sign*2.04,1.49,level===1?3.50:2.15]
    actor=path([actor,[sign*.97,0,1.18],[sign*1.16,0,level===1?2.81:1.62]],p)
    hand=path([[actor[0],.92,actor[2]],grip],Math.min(1,p*2))
    if(p>=.5){hand=path([grip,lift,drop],(p-.5)*2);pot.x=hand[0];pot.y=hand[1]-.24;pot.z=hand[2]-.70}
   }
   if(r.id==='plate'){
    const p=progress(r)
    actor=path([actor,[0,0,1.65],[0,0,2.97]],p)
    for(const pot of pots)pot.z=1.45+1.35*p
    hand=[actor[0],1.16,actor[2]+.26]
   }
  }
  pots.forEach((pot,i)=>{
   const lift=records.find(r=>r.id===['left','right'][i])
   pot.q=heat(i,time,lift?lift.start+1:null)
  })
  return {time,actor,pots,turn:atPass,hand,service:progress(records.find(r=>r.id==='plate'))}

 }
 return {sample,records,legal,clock:()=>t,outcome:()=>outcome,step:id=>run.agent.execute({id})}
}
export function replay(level,seed,actions){
 const e=episode(level,seed)
 for(const a of actions)if(!e.step(a).accepted)throw Error('Rejected '+a)
 return e
}
export function enumerate(level,seed){
 const nodes=[],wins=[]
 function visit(prefix){
  const e=replay(level,seed,prefix),actions=e.legal(),outcome=e.outcome()
  const node={prefix,t:e.clock(),actions,outcome}
  nodes.push(node)
  if(outcome==='success')wins.push(prefix)
  let continuation=outcome==='success'?[]:null
  for(const id of actions){
   const suffix=visit([...prefix,id])
   if(continuation===null&&suffix!==null)continuation=[id,...suffix]
  }
  node.canStillSucceed=continuation!==null
  node.exampleSuccessSuffix=continuation
  const first=e.records.find(r=>r.id==='left'||r.id==='right')
  node.firstCommit=first?{choice:first.id,t:first.start}:null
  return continuation
 }
 visit([])
 return {seed,nodes,wins}
}
// Privileged controller: compare heating rates, then forecast passive cooling.
export function oracle(level,seed){
 const e=episode(level,seed)
 const advance=id=>{if(!e.step(id).accepted)throw Error('Oracle rejected: '+id)}
 const initial=e.sample().pots
 advance('observe')
 const slopes=e.sample().pots.map((p,i)=>p.q-initial[i].q)
 const order=slopes[0]>slopes[1]?['left','right']:['right','left']
 advance('walk');order.forEach(advance)
 if(level===2){
  while(e.clock()<11&&e.sample().pots.some(p=>p.q-.4>8.2+1e-8))advance('wait')
  advance('plate')
 }
 if(e.outcome()!=='success')throw Error('Unsolved development world '+level+'/'+seed)
 return e
}
