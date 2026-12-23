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
  const actor=[0,0,1.95+.35*atPass]
  const pots=['left','right'].map((id,i)=>{
   const x=i?1.15:-1.15,r=records.find(r=>r.id===id),p=progress(r)
   const carried=Math.max(0,2*p-1)
   if(r&&time>r.start&&time<r.start+2){
    const reach=1-Math.abs(2*p-1);actor[0]=x*reach;actor[2]=2.3-.85*reach
   }
   const plate=progress(records.find(r=>r.id==='plate'))
   const z=.15+1.55*carried+.40*plate
   return {x,z,y:1.25+.25*Math.sin(Math.PI*carried),q:heat(i,time,r? r.start+1:null)}
  })
  return {time,actor,pots,turn:atPass}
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
  nodes.push({prefix,t:e.clock(),actions,outcome})
  if(outcome==='success')wins.push(prefix)
  for(const id of actions)visit([...prefix,id])
 }
 visit([])
 return {seed,nodes,wins}
}
// Privileged planner: simulate every continuation and prefer the earliest successful service.
export function oracle(level,seed){
 const plans=enumerate(level,seed).wins
 if(!plans.length)throw Error('No solution')
 const ticks=a=>a.reduce((t,id)=>t+duration[id],0)
 return replay(level,seed,plans.sort((a,b)=>ticks(a)-ticks(b))[0])
}
