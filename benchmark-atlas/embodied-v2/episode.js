import {world,plan} from '../src/tasks'
import {createEpisode} from '../../benchmark-stage1/src/runner'
import {routes} from './routes'

const mix=(a,b,p)=>a+(b-a)*p
function interpolate(a,b,p){return a.map((v,i)=>mix(v,b[i],p))}
function aim(p,target){const [x,y,z]=target.map((v,i)=>v-p[i]-(i===1?1.03:0))
 return [Math.atan2(x,z),Math.atan2(y,Math.hypot(x,z))]}
function turn(a,b,p){return a+Math.atan2(Math.sin(b-a),Math.cos(b-a))*p}
function gridPoint(w,[x,z]){const g=w.fire.layout;return [(x-(g[0].length-1)/2)*10.5/g[0].length,.12,(z-(g.length-1)/2)*6.35/g.length]}
export function episode(id,level,seed){
 const w=world(id,level,seed),c=w.config,r={...routes[id]},seconds=1
 if(w.fire){r.origin=gridPoint(w,w.fire.travel(0,0).path[0]);r.prep=r.origin;r.stage=[r.origin,r.origin];r.blind=[r.origin[0],.55,r.origin[2]+1]}
 function workAngles(p){
  if(id==='clean')return aim(p,[p[0],.30,p[2]-.10])
  if(id==='conveyor')return aim(p,[p[0],.78,p[2]+.33])
  if(id==='green')return aim(p,[p[0],.8,3.75])
  if(id==='train')return aim(p,[p[0],1.65,p[2]+(p[2]>0?1:-1)])
  return aim(p,r.blind)
 }
 const initial={p:r.origin,angles:aim(r.origin,r.target),cup:0,cart:[-2.71,0,1.93],branch:null,phase:'observe'}
 const segments=[];let state=structuredClone(initial),tick=0
 const select=c.span.map((_,k)=>'route'+k)
 const duration=id==='fire'?1:id==='ball'?3:2
 const routeDuration=k=>id==='train'&&k===1?8:id==='clean'||id==='ball'?2:1
 // Action IDs are constant across seeds, including when a route will fail.
 const specs=[['wait',1],['prepare',duration],...select.map((x,k)=>[x,routeDuration(k)]),...c.span.map((n,i)=>['execute'+i,n])].map(([id,durationTicks])=>({id,durationTicks}))
 function legal(){
  if(state.phase==='observe')return tick===1?['prepare']:['wait']
  if(state.phase==='prepared')return select
  if(state.phase==='staged')return tick>=c.cutoff?['wait','execute'+state.branch]:['wait']
  return []
 }
 function frame(seg,t){
  const {a,b,start,end,path,action}=seg,p=Math.max(0,Math.min(1,(t-start)/(end-start)))
  const f=p*(path.length-1),i=Math.min(path.length-2,Math.floor(f))
  const pos=interpolate(path[i],path[i+1],f-i)
  const angles=[turn(a.angles[0],b.angles[0],p),mix(a.angles[1],b.angles[1],p)]
  if(w.fire&&action.startsWith('execute')&&path.length>2){
   const facing=j=>{for(let n=j;n<path.length-1;n++){const u=path[n],v=path[n+1];if(Math.hypot(u[0]-v[0],u[2]-v[2])>.001)return Math.atan2(v[0]-u[0],v[2]-u[2])}return b.angles[0]}
   angles[0]=turn(i===0?a.angles[0]:facing(i-1),facing(i),f-i)
  }
  return {p:pos,angles,cup:mix(a.cup,b.cup,p),cart:interpolate(a.cart,b.cart,p),branch:b.branch,phase:p===1?b.phase:a.phase}
 }
 const run=createEpisode({tickUs:seconds*1e6,deadlineTick:c.deadline,actions:specs,open:()=>({
  read:()=>({observation:{},view:{}}),inspect:()=>state,readLegacyTrace:()=>[],accepts:id=>legal().includes(id),
  advance(action,n,stop){
   const start=tick,a=structuredClone(state),b=structuredClone(a);let end=stop,outcome='running',path=null
   if(action==='prepare'){b.p=r.prep;b.angles=workAngles(b.p);b.phase='prepared'}
   if(action.startsWith('route')){b.branch=Number(action.at(-1));b.phase='staged';b.p=r.stage[b.branch]
    // While pushing, look down at the box and the immediate path, away from the robot lane.
    b.angles=workAngles(b.p)
    if(id==='train'&&b.branch===1)path=[a.p,[3.43,.58,2.09],[4.66,2.89,2.09],[4.66,2.89,-2.35],[3.43,.58,-2.35],b.p]
    if(id==='clean')b.cart=[b.p[0],0,2.04]
   }
   if(action.startsWith('execute')){
    const k=a.branch;end=Math.min(stop,w.resolveEnd(tick,k));const elapsed=(end-start)/n
    if(w.fire){path=w.fire.travel(tick,k).path.slice(0,end-start+1).map(p=>gridPoint(w,p));b.p=path.at(-1)}
    else{b.p=r.end[k];if(r.via)path=[a.p,r.via,b.p]}
    b.angles=aim(b.p,w.fire?[b.p[0],1,b.p[2]-1]:r.target)
    if(id==='ball')b.cup=a.cup+Math.sign((k?1:-1)*1.44-a.cup)*Math.min(Math.abs((k?1:-1)*1.44-a.cup),.50*(end-start))
    if(id==='clean')b.cart=[b.p[0],0,-1.02]
    let ok=w.wins(start,k)&&Math.hypot(...a.p.map((v,i)=>v-r.stage[k][i]))<.01
    if(id==='train'){const carX=-3.81+Math.min(w.sample(end).u,1.55)*5
     ok=ok&&Math.abs(b.p[0]-carX)<=1.825&&Math.abs(b.p[2]+.85)<=.57}
    if(id==='dock'){const sea=w.sample(end);b.p=[...b.p];b.p[1]=1.08+.52*(sea.height+(k?1:-1)*sea.tilt)}
    if(id==='ball'){const ball=w.sample(end);ok=ok&&Math.abs(b.cup-(ball.branch?1:-1)*1.44)<.05}
    if(id==='clean')ok=ok&&Math.abs(a.cart[0]-(-1.82+4.82*(k?.65:.35)))<.01
    outcome=ok?'success':'collision';b.phase='terminal'
    if(!w.fire&&elapsed<1){b.p=interpolate(a.p,b.p,elapsed);b.cart=interpolate(a.cart,b.cart,elapsed);b.cup=mix(a.cup,b.cup,elapsed);path=null;outcome='timeout'}
   }
   if(outcome==='running'&&w.fire&&w.fire.idle(end)!=='running')outcome='collision'
   if(outcome==='running'&&end===c.deadline)outcome='timeout'
   if(outcome!=='running')b.phase='terminal'
   segments.push({start,end,action,a,b,path:path??[a.p,b.p],outcome});tick=end;state=b
   return {tick,outcome,samples:[],events:outcome==='running'?[]:[{tick,kind:outcome==='collision'?'physical_failure':outcome,name:outcome}]}
  }
 })},'partial')
 function sample(t){
  if(!Number.isFinite(t)||t<0||t>tick)throw RangeError('Frame outside executed interval')
  const seg=segments.find(s=>t<=s.end),body=seg?frame(seg,t):initial
  return {tick:t,seconds:t*seconds,body,dynamics:w.sample(w.fire?Math.floor(t):t),action:seg?.action??null,progress:seg?(t-seg.start)/(seg.end-seg.start):0}
 }
 return {id,level,seed,w,r,seconds,segments,sample,legal,clock:()=>tick,outcome:()=>run.agent.observe().outcome,step:id=>run.agent.execute({id})}
}
export function oracle(e){
 // Choose a feasible terminal time and branch from native physics, then actually stage and execute.
 const earliest=Math.max(e.w.config.cutoff,1+(e.id==='fire'?1:2)+1)
 const options=plan(e.w).filter(([t,k])=>t>=Math.max(earliest,1+(e.id==='fire'?1:e.id==='ball'?3:2)+(e.id==='train'&&k===1?8:e.id==='clean'||e.id==='ball'?2:1)))
 if(!options.length)return false
 const [at,k]=options[Math.floor((options.length-1)/2)]
 for(const id of ['wait','prepare','route'+k])if(!e.step(id).accepted)return false
 while(e.clock()<at)e.step('wait')
 e.step('execute'+k);return e.outcome()==='success'
}
