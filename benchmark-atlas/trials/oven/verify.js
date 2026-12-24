// Evaluator entrypoint. The image-history witness is given only the image agent.
import {episode} from '../../embodied-v2/episode'
import {sensors} from './view'
import {visualAgent} from '../../embodied-v2/sensors'
const bytes=c=>c.getContext('2d').getImageData(0,0,c.width,c.height).data
const hash=async a=>Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256',a)),i=>i.toString(16).padStart(2,'0')).join('')
function changed(a,b){let n=0;for(let i=0;i<a.length;i+=4)if(Math.max(Math.abs(a[i]-b[i]),Math.abs(a[i+1]-b[i+1]),Math.abs(a[i+2]-b[i+2]))>10)n++;return n}
export async function verify(report){
 const {id,level,worlds}=report,members=report.blindCandidate?.members??[0,1],flags=new Set(),histories=[],witness=[],paths=[]
 let firstEvidence=null,historyDifference=0
 const check=(value,reason)=>{if(!value)flags.add(reason)}
 check(!!report.blindCandidate,'SHARED_FIXED_TIMING')
 // The only two public pre-route history samples before the turn are at ticks 0 and 1.
 for(const {seed} of worlds){
  const e=episode(id,level,seed),s=sensors(e),policy=visualAgent(e,s,'limited')
  try{const initial=policy.observe().data,first=policy.execute('wait').image.data
   if(seed===members[0])firstEvidence=[initial,first]
   if(seed===members[1])historyDifference=Math.max(changed(firstEvidence[0],initial),changed(firstEvidence[1],first))
   histories.push({seed,key:await hash(initial)+'.'+await hash(first),changed:changed(initial,first)})
  }finally{s.dispose()}
 }
 for(const seed of members){
  const e=episode(id,level,seed),s=sensors(e),agent=visualAgent(e,s,'limited')
  try{const hist=await hash(agent.observe().data)+'.'+await hash(agent.execute('wait').image.data)
   const compatible=histories.filter(h=>h.key===hist).map(h=>h.seed)
   const op=worlds[compatible[0]].wins.find(op=>compatible.every(i=>worlds[i].wins.includes(op)))
   let outcome=null
   if(op){const [k,t]=op.split('@').map(Number)
    let now=1;for(const command of ['prepare','route'+k])now+=agent.execute(command).elapsed
    while(now<t)now+=agent.execute('wait').elapsed
    outcome=agent.execute('execute'+k).outcome}
   witness.push({seed,compatible,op,outcome});check(outcome==='success','NO_IMAGE_HISTORY_WITNESS')
  }finally{s.dispose()}
 }
 check(historyDifference>=16&&histories[members[0]].key!==histories[members[1]].key&&members.every(i=>histories[i].changed>=16),'WEAK_IMAGE_HISTORY')
 for(const seed of members){
  const routes=episode(id,level,seed).w.config.span.length
  for(let k=0;k<routes;k++){
   const e=episode(id,level,seed),s=sensors(e),rows=[];let held=null,hiddenChange=false
   try{
    async function measure(hidden){
     const t=e.clock(),snap=e.sample(t),[a,b]=s.pair(snap),full=bytes(a),limited=bytes(b)
     const fullHash=await hash(full),limitedHash=await hash(limited),lm=s.evidence('limited',b)
     const fm=s.evidence('full',a,null,10),target=[]
     for(let n=0;n<s.targetCount;n++)target.push(s.targetCount===1?fm:s.evidence('full',null,n,10))
     check(target.length&&target.every(v=>v>=12),'INDIVIDUAL_TARGET_BELOW_12PX');check(fm>=32,'FULL_TARGET_BELOW_32PX')
     if(hidden)check(lm===0,'LIMITED_TARGET_VISIBLE')
     else check(lm>=12,'NO_VISIBLE_EVIDENCE')
     if(snap.body.phase==='staged'){if(!held)held=full;else if(changed(held,full)>=16)hiddenChange=true}
     rows.push({t,hidden,fullHash,limitedHash,fullMask:fm,limitedMask:lm,target})
     if(e.clock()!==t)throw Error('Optics advanced clock')
    }
    await measure(false);e.step('wait');await measure(false);e.step('prepare');await measure(true)
    e.step('route'+k)
    while(e.outcome()==='running'){await measure(true);e.step('wait')}
    check(hiddenChange,'NO_FULL_EVOLUTION_WHILE_STATIONARY')
    paths.push({seed,k,hiddenChange,rows})
   }finally{s.dispose()}
  }
 }
 let historicalSeparation=false,globalSeparation=false
 for(const a of paths.filter(p=>p.seed===members[0])){
  const b=paths.find(p=>p.seed===members[1]&&p.k===a.k)
  for(const x of a.rows){const y=b.rows.find(v=>v.t===x.t);if(!y)continue
   if(x.hidden){check(x.limitedHash===y.limitedHash,'LATEST_OR_REOBSERVATION_LEAK')
    if(x.fullHash!==y.fullHash)globalSeparation=true}
   else if(x.limitedHash!==y.limitedHash)historicalSeparation=true
  }
 }
 check(historicalSeparation,'NO_HISTORY_SEPARATION');check(globalSeparation,'NO_FULL_PAIR_SEPARATION')
 return {revision:2,members,eligibility:flags.size?'INTERACTIVE':'VISUAL_VALIDATED',reasons:[...flags],historyDifference,histories,witness,paths,coverage:'All public preterminal observation/receipt states on each legal route for the two selected seeds; before prepare the wait is forced, after route only wait or irreversible execution is legal. Both modes use 512x320 RGBA8. No intermediate action RGB is emitted to policies.'}
}
