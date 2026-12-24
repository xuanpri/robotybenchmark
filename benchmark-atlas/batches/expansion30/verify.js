import {device,studio,frame} from './scene'
import {agent,digest,diff,read} from './sensor'
import {session,replay} from './runner'
const pathKey=JSON.stringify
export async function certify(report){
 const {id,pair,worlds}=report,dev=device(),rig=studio(id,dev)
 const failures=[],rows=[],bank=[],images=[],witness=[]
 const check=(ok,test,example)=>{if(!ok&&!failures.some(f=>f.test===test))failures.push({test,example})}
 try{
  for(const w of worlds){
   const e=session(id,w.seed),a=agent(e,rig),first=a.observe(),last=a.execute('observe').image
   bank.push({seed:w.seed,history:[await digest(first),await digest(last)],changed:diff(first,last)});images.push([first,last])
  }
  const [i,j]=pair
  check(report.eligible,'shared fixed plan or no solvable pair',report.allFixed[0])
  check(worlds.every(w=>w.oracle.outcome==='success'),'oracle incomplete',worlds.map(w=>w.oracle.outcome))
  const historyDifference=Math.max(...[0,1].map(k=>diff(images[i][k],images[j][k])))
  check(historyDifference>=16&&pair.every(n=>bank[n].changed>=16),'weak early history',{pair,historyDifference,temporalChanges:pair.map(n=>bank[n].changed)})
  const projections=pair.map(n=>worlds[n].wins.map(plan=>{const k=plan.findIndex(a=>!['wait','walk','observe'].includes(a));return {first:plan[k],start:3+plan.slice(2,k).length,suffix:plan.slice(k+1)}}))
  const firstChoices=projections.map(v=>[...new Set(v.map(x=>x.first))])
  const sharedFirst=firstChoices[0].filter(v=>firstChoices[1].includes(v)),choiceClaim=id.endsWith('L2')||['10','17','30'].includes(id.slice(0,2))
  if(choiceClaim)check(!sharedFirst.length,'shared first irreversible choice',projections.map(a=>a.find(v=>v.first===sharedFirst[0])))
  for(const n of pair){
   const a=agent(session(id,n),rig),h=[await digest(a.observe()),await digest(a.execute('observe').image)]
   const compatible=bank.filter(b=>pathKey(b.history)===pathKey(h)).map(b=>b.seed)
   const plan=worlds[compatible[0]]?.wins.find(p=>compatible.every(k=>worlds[k].wins.some(q=>pathKey(q)===pathKey(p))))
   let outcome=null
   if(plan)for(const cmd of plan.slice(1)){if(!a.actions().includes(cmd))throw Error('witness illegal');outcome=a.execute(cmd).outcome}
   witness.push({seed:n,compatible,plan,outcome});check(outcome==='success','no successful image-history policy',n)
  }
  const maps=pair.map(n=>new Map(worlds[n].nodes.map(v=>[pathKey(v.path),v]))),cache=new Map()
  async function measure(n,path){
   const e=replay(id,n,path),f=frame(e),key=pathKey([n,f.t,f.base,f.hand,f.loads,f.yaw,f.stroke,f.state])
   if(cache.has(key))return cache.get(key)
   rig.sync(f);const full=read(rig,'full'),limited=read(rig,'limited')
   const fullPx=diff(full,read(rig,'full',[0,1])),perTarget=[0,1].map(k=>diff(full,read(rig,'full',[k]))),visible=diff(limited,read(rig,'limited',[0,1]),0)
   const m={fullHash:await digest(full),limitedHash:await digest(limited),fullPx,perTarget,limitedTargetPx:visible}
   cache.set(key,m);return m
  }
  const minFull=[Infinity,Infinity]
  for(const key of new Set([...maps[0].keys(),...maps[1].keys()])){
   const [a,b]=maps.map(m=>m.get(key))
   if(a?.outcome!=='running'&&b?.outcome!=='running')continue
   const path=(a??b).path,hidden=path.includes('walk')
   // Early success/failure following an irrevocable commitment is a public result.
   if([a,b].some(v=>v?.outcome!=='running')){
    const survivor=a?.outcome==='running'?0:1,m=await measure(pair[survivor],path)
    check(m.fullPx>=32&&m.perTarget.every(x=>x>=12),'Full target below threshold',path)
    check(!hidden||m.limitedTargetPx===0,'Limited target visible',path);rows.push({path,hidden,survivor,measurement:m});continue
   }
   const m=[await measure(i,path),await measure(j,path)]
   check(pathKey(a.actions)===pathKey(b.actions)&&a.t===b.t,'public action leak',path)
   for(const one of m){
    check(one.fullPx>=32&&one.perTarget.every(x=>x>=12),'Full target below threshold',[path,one])
    check(hidden?one.limitedTargetPx===0:one.limitedTargetPx>=32,'Limited visibility',[path,one])
    one.perTarget.forEach((v,k)=>minFull[k]=Math.min(v,minFull[k]))
   }
   if(hidden)check(m[0].limitedHash===m[1].limitedHash,'paired hidden pixels differ',path)
   if(hidden&&path.at(-1)==='wait'){
    for(const n of pair){
     const prev=replay(id,n,path.slice(0,-1));rig.sync(frame(prev));const before=read(rig,'full');prev.step('wait');rig.sync(frame(prev));check(diff(before,read(rig,'full'))>=16,'Full stationary waiting change below threshold',[n,path])
    }
   }
   rows.push({path,t:a.t,hidden,measurements:m})
  }
  const pre=rows.filter(r=>r.hidden&&r.measurements&&r.path.every(a=>['observe','walk','wait'].includes(a)))
  check(pre.some(r=>r.measurements[0].fullHash!==r.measurements[1].fullHash),'Full worlds visually indistinguishable',pair)
  return {id,pair,historyDifference,status:failures.length?'FAILED':'VISUAL_VALIDATED',failures,firstChoices,sharedFirst,projections,history:bank,witness,minFull,shortcuts:{sharedFixed:report.allFixed,lastVisibleFrameSame:bank[i].history[1]===bank[j].history[1],hiddenWaits:pre.map(r=>({t:r.t,same:r.measurements[0].limitedHash===r.measurements[1].limitedHash}))},rows}
 }finally{rig.dispose();dev.dispose();dev.forceContextLoss()}
}
