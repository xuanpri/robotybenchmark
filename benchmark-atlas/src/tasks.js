// Evaluator only. One tick is half a second except for the native fire step.
import {createEpisode} from '../../benchmark-stage1/src/runner'
import {createFire4,createFire5} from '../../fire-smoke-escape/src/scenario'
import {burningAt,smokeAt,initialState,step} from '../../fire-smoke-escape/src/simulator'
import {planEscape} from '../../fire-smoke-escape/src/solver'
import {move} from '../../hidden-object-dynamics/src/layout'
export const catalog=[
 ['oven','烤箱取餐','Oven Timing','热传导与上色','在金黄窗口取出烤盘','比较两盘受热，先取达到目标的一盘',['取左盘','取右盘']],
 ['conveyor','隧道包裹分拣','Conveyor Sorting','匀速运输与分流','在目标件通过分流点时拨杆','考虑第二件到达的先后，选择空闲支线',['拨入近线','拨入远线']],
 ['train','隧道列车换乘','Train Transfer','减速、停车与发车','提前走到站台，在停车期间登车','观察支线列车与道岔节拍，选择接驳站台',['去一号台','去二号台']],
 ['dock','潮汐浮桥通行','Tidal Dock','潮位与浮桥纵摇','在桥面齐平时走上浮桥','同时预测潮位和桥面倾角，选择齐平的一端',['走左桥端','走右桥端']],
 ['rotary','旋转工位装配','Rotary Assembly','相位同步与分度','在工件进入压装位前启动压头','根据夹具转角和第二主轴的位置选择压头',['启动 A 头','启动 B 头']],
 ['green','温室灌溉控制','Greenhouse Irrigation','供水累积与蒸散','提前转动截止阀，使苗床含水量落入目标区间','两条支路蒸散速率不同，优先关闭适宜的阀门',['关一号阀','关二号阀']],
 ['wheel','摩天轮登乘','Ferris Wheel Boarding','圆周运动与座舱身份','在橙色座舱到达登乘口时登乘','预测相邻蓝色座舱和检票闸节拍，选择入口',['进橙色门','进蓝色门']],
 ['clean','扫地机器人避让','Cleaning Robot','反射运动与扫掠接触','搬运推车时避开移动清洁机','两台清洁机交错运动，选择安全通道',['走近通道','走远通道']],
 ['fire','烟雾走廊逃生','Fire Escape','图上传播与通风','根据初期火势及时选择可通行出口','跟踪风门打开后的烟雾传播，选择逃生路线',['走出口 A','走出口 B']],
 ['ball','多球碰撞分离','Hidden Ball Dynamics','碰撞、滚动与到达','根据来球速度把接收杯送到出口','预测两球碰撞后的速度及分岔，选择接收杯位置',['接近侧轨','接远侧轨']]
].map(([id,zh,en,mechanism,l1,l2,actions],i)=>({id,zh,en,mechanism,l1,l2,actions,number:i+1}))
export const seeds=[0,1,2,3,4,5,6,7]
const clip=x=>Math.min(1,Math.max(0,x)),mod=(x,m)=>((x%m)+m)%m,triangle=x=>1-Math.abs(mod(x,2)-1)
const durations={oven:3,conveyor:2,train:4,dock:3,rotary:2,green:3,wheel:3,clean:4,ball:3}
const fireCache=new Map()
function fireKernel(level,seed){
 const cacheKey=level+'-'+seed%2
 if(fireCache.has(cacheKey))return fireCache.get(cacheKey)
 const side=seed%2?'B':'A',w=(level===1?createFire4:createFire5)(side)
 const init=initialState(w),routes=['EXIT_A','EXIT_B'].map(k=>planEscape(w,false,[k],init).actions)
 const stations=w.layout.exits
 function state(t){
  const smoke=['EXIT_A','EXIT_B'].map(k=>smokeAt(w,stations[k],t))
  const cells=burningAt(w,t)
  return {u:clip(smoke[0]/700),secondary:clip(smoke[1]/700),cells,smoke}
 }
 function travel(t,k){
   let agent=init
   for(let i=0;i<t&&agent.outcome==='running';i++)agent=step(w,agent,'WAIT')
   const path=[agent.position]
   for(const action of routes[k]){if(agent.outcome!=='running')break;agent=step(w,agent,action);path.push(agent.position)}
   return {ok:agent.outcome==='escaped',end:agent.step,path}
 }
 function idle(t){
   let agent=init
   while(agent.step<t&&agent.outcome==='running')agent=step(w,agent,'WAIT')
   return agent.outcome
 }
 const kernel={sample:state,travel,idle,span:routes.map(r=>r.length),cutoff:level===1?2:3,deadline:w.maxSteps,layout:w.layout.grid}
 fireCache.set(cacheKey,kernel);return kernel
}
export function world(id,level,seed){
 const meta=catalog.find(row=>row.id===id)
 if(!meta||![1,2].includes(level)||!seeds.includes(seed))throw RangeError('Unknown recipe or seed')
 const slow=seed%2===0,pace=(slow?.043:.069)*(1+.023*(seed>>2)),phase=(seed>>1)%2,complex=level===2
 const fire=id==='fire'?fireKernel(level,seed):null
 const branches=complex||fire?2:1,span=fire?.span??[durations[id],durations[id]],cutoff=fire?.cutoff??5,deadline=fire?.deadline??32
 function sample(t){
   if(fire)return fire.sample(t)
   const q=pace*t,r=complex?(phase?.88:1.24):1
   switch(id){
   case 'oven':{const cook=x=>1-Math.exp(-x);return {u:cook(q),secondary:cook(q*r*(slow?1.27:.87))}}
   case 'conveyor':return {u:clip(q),secondary:clip(.08+q*r*.92)}
   case 'train':{const approach=x=>x<1?1-(1-x)**1.5:x<1.15?1:1+(x-1.15)*.72
     return {u:approach(q),secondary:triangle(q*r+.17)}}
   case 'dock':{const height=Math.cos(2.9*q+.12),tilt=complex?.32*Math.sin(5*q+(phase?2.7:-.5)):0
     return {u:(height+1)/2,height,tilt,secondary:(tilt+.32)/.64}}
   case 'rotary':return {u:mod(q*.85+.18,1),secondary:mod(q*1.3+(phase?.62:.07),1)}
   case 'green':return {u:1-Math.exp(-q*1.3),secondary:1-Math.exp(-q*r*(slow?1.65:1.12))}
   case 'wheel':return {u:mod(q*.91+.12,1),secondary:triangle(q*r*1.5+.12)}
   case 'clean':return {u:triangle(q*1.9+.07),secondary:triangle(q*1.61+(phase?.18:.87))}
   case 'ball':{
     // Straight guide under constant acceleration, followed by free roll.
     // A stationary equal-mass striker exchanges velocities with the marked ball.
     const contact=.37,acc=.006,v0=pace*.74,v2=complex?(phase?.009:-.005):0
     const relative=v0-v2,hit=(-relative+Math.sqrt(relative**2+2*acc*contact))/acc
     const vin=v0+acc*hit,e=.82,atHit=contact+v2*hit,elapsed=Math.max(0,t-hit)
     const out=complex?((1+e)*vin+(1-e)*v2)/2:vin
     const recoil=((1-e)*vin+(1+e)*v2)/2
     const striker=t<hit?v0*t+.5*acc*t*t:atHit+recoil*elapsed
     const target=t<hit?(complex?contact+v2*t:striker):atHit+out*elapsed
     return {u:target,secondary:striker,branch:complex&&out>.068?1:0}
   }}
 }
 function wins(t,k){
   if(fire)return fire.travel(t,k).ok
   const end=t+span[k],s=sample(end),a=sample(t),which=complex?k:0
   switch(id){
   case 'oven':case 'green':{
     const value=which?s.secondary:s.u,other=which?s.u:s.secondary,target=id==='oven'?.49:.53
     return Math.abs(value-target)<.04&&(!complex||value>=other)
   }
   case 'conveyor':return Math.abs(s.u-.79)<.065&&(!complex||which===Number(s.secondary>s.u))
   case 'train':return s.u===1&&(!complex||which===Number(s.secondary>.72))
   case 'dock':return Math.abs(s.height+(which?1:-1)*s.tilt)<.105&&(!complex||Math.abs(s.height+(which?1:-1)*s.tilt)<=Math.abs(s.height-(which?1:-1)*s.tilt))
   case 'rotary':return Math.abs(s.u-.77)<.065&&(!complex||which===Number(s.secondary>.50))
   case 'wheel':return Math.abs(s.u-(which?.67:.87))<.052&&(!complex||which===Number(s.secondary>.52))
   case 'clean':{
     const lane=which?.65:.35
     // The swept path is occupied by the cart while the carrier traverses it.
     const paths=[[1.9,.07],...(complex?[[1.61,phase?.18:.87]]:[])]
     for(const [speed,offset] of paths){
       const a=t*pace*speed+offset,b=end*pace*speed+offset
       const values=[triangle(a),triangle(b)]
       for(let turn=Math.ceil(a);turn<=b;turn++)values.push(triangle(turn))
       if(Math.min(...values)<lane+.14&&Math.max(...values)>lane-.14)return false
     }
     return true
   }
   case 'ball':return s.u>=.95&&s.u<=1.10&&a.u<1&&which===s.branch&&Math.abs(move(0,which?1.44:-1.44,span[k]*.5)-(which?1.44:-1.44))<.05
   }
 }
 const config={version:1,id,level,seed,span:span.slice(0,branches),cutoff,deadline,actions:meta.actions.slice(0,branches)}
 return {config,sample,wins,fire,resolveEnd:(t,k)=>fire?fire.travel(t,k).end:t+span[k]}
}
export function open(w,sensor='partial'){
 const {config:c}=w
 const actions=[{id:'wait',durationTicks:1},...c.span.map((n,i)=>({id:'act'+i,durationTicks:n}))]
 return createEpisode({tickUs:w.fire?1000000:500000,deadlineTick:c.deadline,actions,open(){
   let tick=0,result='running',choice=null
   function read(){
     const s=w.sample(tick)
     let signal=s
     if(c.id==='ball')signal={u:s.u,secondary:s.secondary,rail:s.u>.63?s.branch:null}
     if(c.level===1&&['oven','green','train','rotary','wheel','clean'].includes(c.id))signal={u:s.u}
     const observation={signal:sensor==='full'||tick<c.cutoff?signal:null}
     return {observation,view:{kind:'atlas',observation}}
   }
   return {read,inspect:()=>({tick,world:w.sample(tick),choice}),readLegacyTrace:()=>[],
     accepts:id=>id==='wait'||tick>=c.cutoff,
     advance(id,n,stop){
       const t=tick,k=Number(id.slice(3)),events=[]
       if(id!=='wait'){choice={start:t,branch:k};const end=w.resolveEnd(t,k)
         tick=Math.min(stop,Math.max(t+1,end))
         result=end<=t+n&&end<=c.deadline&&w.wins(t,k)?'success':end>c.deadline?'timeout':'collision'
       }else{tick=stop;const idle=w.fire?.idle(tick);if(idle&&idle!=='running'&&idle!=='timeout')result='collision';else if(tick===c.deadline)result='timeout'}
       if(result!=='running')events.push({tick,kind:result==='collision'?'physical_failure':result,name:result==='collision'?'missed_operation':result})
       return {tick,outcome:result,events,samples:[]}
     }}
 }},sensor)
}
export function plan(w){
 const success=[]
 for(let t=w.config.cutoff;t<w.config.deadline;t++)for(let k=0;k<w.config.span.length;k++){
   if((!w.fire||w.fire.idle(t)==='running')&&w.resolveEnd(t,k)<=w.config.deadline&&w.wins(t,k))success.push([t,k])
 }
 return success
}
