// The confirmed cards are grouped by environment. Times are seconds, layout units metres.
export const batches=[['02','03','05','13','15'],['19','22','23','24','25'],['26','28','29','33','34'],['37','38','40','42','43'],['44','45','47','48','49','51']]
export const clamp=(n,a=0,b=1)=>Math.max(a,Math.min(b,n))
export const mix=(a,b,u)=>a+(b-a)*u
const {sin,cos,PI}=Math
const windowAt=(q,w=.15)=>Math.abs(q-1)<w
const openArc=(q,w=.53)=>Math.abs(sin((q-1)*2.2))<w
// kind determines which operations physically remain after the first commitment.
const task=(family,kind,prep,operations,accept)=>({family,kind,prep,operations,accept})
export const tasks={
 '02':task('milk','both','到背柜取杯',['关左炉','关右炉'],q=>q>=.83&&q<=1.12),
 '03':task('coffee','select','绕机身取空杯',['将杯扣入近槽','将杯扣入远槽'],(q,b)=>openArc(q,.32)&&cos((q-1)*3+b*.18)>.86),
 '05':task('ice','both','取衬盒',['转运左份装盒','转运右份装盒'],q=>windowAt(q,.16)),
 '13':task('lift','select','走入换乘连廊',['到西厅呼梯','到东厅呼梯'],q=>q>.77&&q<=1.04),
 '15':task('rail','bypass','推车到岗亭背面',['驶过平交板','驶上外绕坡'],q=>openArc(q,.47)),
 '19':task('lock','both','进入闸门操作房',['驶入西闸室','驶入东闸室'],q=>Math.abs(1-q)<.16),
 '22':task('press','stage','将料盘推到送料口',['连续送料','送入缓冲窝'],q=>openArc(q,.51)),
 '23':task('forge','tools','到隔热屏后取夹钳',['夹送左件','夹送右件'],q=>windowAt(q,.18)),
 '24':task('arms','select','移至交接墙侧',['西窗交接','东窗交接'],q=>openArc(q,.26)),
 '25':task('gear','select','移到导套操作侧',['插入近销','插入远销'],(q,b,l)=>openArc(q,.28)&&(!l||Math.abs(sin((q-1)*(b?4:3)))<.38)),
 '26':task('orchard','both','到棚后取果筐',['剪取西树果实','剪取东树果实'],q=>q>=.82&&q<1.15),
 '28':task('shade','both','走到卷轴端',['放下西帘','放下东帘'],q=>q>=.84&&q<=1.15),
 '29':task('spray','stage','推干箱到花架口',['连续穿过喷区','送到避水台'],q=>openArc(q,.53)),
 '33':task('swing','stage','推车到维护通道',['整车通过','停入中央凹位'],q=>openArc(q,.55)),
 '34':task('pinball','exit','绕拱罩取接球器',['移至左出口','移至右出口'],q=>q>=.7&&q<=1.05),
 '37':task('bath','both','绕到检修阀箱',['关闭左支阀','关闭右支阀'],q=>windowAt(q,.15)),
 '38':task('laundry','cover','回室内取筐',['收外侧衣物','收内侧衣物'],q=>q>=.83&&q<=1.2),
 '40':task('feeder','both','绕到出料侧取碗',['把浅碗放到左口','把深碗放到右口'],q=>q>=.77&&q<=1.03),
 '42':task('smoke','route','移到监视窗后岔口',['走西走廊','走东走廊'],q=>openArc(q,.48)),
 '43':task('garage','route','进入坡道转角',['驶入内环低道','驶入外环坡道'],q=>q<1.18),
 '44':task('collapse','route','推车到展墙后',['驶过左拱架','驶过右拱架'],q=>q<1.18),
 '45':task('power','both','进库装运物资',['向西货笼卸货','向东货笼卸货'],q=>q<1.15),
 '47':task('pendulum','probe','移到测量滑座',['锁定左测点','锁定右测点'],(q,b,l)=>Math.abs(sin((q-1)*(l?3.2:2.2)))<.31),
 '48':task('coaster','exit','沿坡箱走到接车端',['对接左短轨','对接右短轨'],q=>q>=.7&&q<=1.08),
 '49':task('fluid','both','移到下游杯架',['近管放量杯','远管放量杯'],q=>windowAt(q,.16)),
 '51':task('queue','both','走到缓冲架止挡',['放行上列','放行下列'],q=>openArc(q,.28))
}
export function world(id,seed){
 const [site,grade]=id.split('-'),l2=grade==='L2',d=(seed>>1)*.08,flip=seed%2
 const times=[6+d,10+d]
 if(flip)times.reverse()
 return {...tasks[site],site,l2,seed,times,flip}
}
export function phase(w,i,t,events=[]){
 const done=events.find(e=>e.lane===i&&e.ok)
 const stop=done&&['milk','ice','orchard','shade','bath','forge','laundry','power'].includes(w.family)?Math.min(t,done.end):t
 let q=stop/w.times[i]
 const other=events.find(e=>e.ok&&e.lane===1-i)
 if(other&&w.family==='bath')q+=.35*Math.max(0,stop-other.end)/w.times[i]
 if(other&&w.family==='forge'&&other.tool===1)q+=.10*Math.max(0,stop-other.end)/w.times[i]
 return q
}
// Unfold the billiard strip and fold at each bumper. The car instead rolls down
// one or two grades and samples the mechanical points when its front axle arrives.
export function transit(w,t){
 const span=w.family==='pinball'?1.62:1.0
 const arrival=w.times[0],u=clamp(t/arrival)
 if(w.family==='pinball'){
  const lateral=(w.l2?2.32:1.30)+1.30*(6/arrival-.8)
  const fold=n=>{const p=((n%2)+2)%2;return p<=1?p:2-p}
  const side=fold(.18+lateral),lane=side>.50?1:0
  if(u<.82){const n=u/.82
   return {point:[mix(-2.8,1.18,n),mix(1.50,.91,n),-1.93+span*fold(.18+lateral*n)],lane}}
  const n=(u-.82)/.18
  return {point:[mix(1.18,2.55,n),mix(.91,.55,n),mix(-1.93+span*side,-1.51+lane*1.52,n)],lane}
 }
 const junctionTime=arrival*.72
 const lane=w.l2?Number(Math.cos(junctionTime*1.14)>0):Number(arrival>8)
 const nodes=[[-3,1.85,-1.14],[-1.3,1.10,-.80],[.28,.72,-1.33],[1.30,.61,-.76],[2.55,.55,-1.51+lane*1.52]]
 const clock=[0,.34,.55,.72,1]
 let j=0;while(j<3&&u>clock[j+1])j++
 const dt=(u-clock[j])/(clock[j+1]-clock[j]),travel=.74*dt+.26*dt*dt
 return {point:nodes[j].map((x,k)=>mix(x,nodes[j+1][k],travel)),lane}
}
export function terminalLane(w){return transit(w,w.times[0]).lane}
export function liftHeight(q){
 // Dwell at each landing, then traverse the remaining portion of the interval.
 const cyclic=(q*2+2)%4,level=Math.floor(cyclic)
 const floors=[0,1,2,1,0],u=clamp((cyclic-level-.22)/.68)
 return .045+(floors[level]+(floors[level+1]-floors[level])*u)*.89
}
// Chamber levels match the external pool at 0.63 m. Opening a valid
// valve equalises that chamber until the vessel leaves.
export function lockLevel(w,i,t,events=[]){
 if(events.some(e=>e.lane===i&&e.ok&&t>=e.end))return .63
 return .18+.45*clamp(phase(w,i,t),0,1.48)
}
export function checkWork(w,state,lane,start,end,action){
 const q=t=>phase(w,lane,t,state.events)
 const accept=t=>w.accept(q(t),lane,w.l2)
 const physical=apparatusState(w,lane,end,state.events)
 if(w.family==='milk')return physical.heat>=.69&&physical.foam<=.89
 if(w.family==='ice')return windowAt(physical.softness*(state.chilled===lane?.87:1),.16)
 if(w.family==='coffee'){
  const slot=state.locked??lane, nozzle=lane,arrival=apparatusState(w,slot,end,state.events)
  const aligned=Math.cos(arrival.cupAngle-nozzle*Math.PI)>.982
  return aligned&&(!w.l2||apparatusState(w,nozzle,end).jet>.72)
 }
 if(w.family==='lift')return q(end)>=.72&&q(end)<=1&&(!w.l2||w.times[lane]<8.6)
 if(w.family==='lock'&&w.l2){
  const first=state.events[0]
  if(first&&(first.lane===lane||end-first.end<3))return false
  const level=first?lockLevel(w,first.lane,end,state.events):.63
  return Math.abs(lockLevel(w,lane,end)-level)<.075
 }
 if(w.family==='lock')return physical.stageGap<.075
 if(w.family==='arms')return Math.abs(Math.sin(physical.arm))<.32
 if(w.family==='gear')return Math.abs(physical.tooth)<.48&&(!w.l2||Math.abs(Math.sin((phase(w,lane,end)-1)*(lane?6:3)))<.48)
 if(w.family==='shade')return physical.lightDose>=.68&&q(end)<1.16
 if(w.family==='bath')return physical.water>=.70&&physical.water<=.90
 if(w.family==='power')return physical.battery>.035
 if(w.family==='laundry')return physical.moisture<.20&&(!w.l2||end<=8.7||state.covered===lane)
 if(w.family==='fluid'){
  // A cup stays at the nozzle for the last second of the placement command.
  const volume=[0,.25,.5,.75,1].reduce((sum,u,j)=>sum+apparatusState(w,lane,end-1+u).flow*(j===0||j===4?.125:.25),0)
  return volume>=.73
 }
 if(w.family==='queue')return Math.abs(q(end)-1)<.20&&Math.cos((end-Math.round(w.times[lane]))*Math.PI/2)>.6
 if(w.family==='pendulum'){
  const pos=(i)=> (i?.72:-.72)+1.50*Math.sin(apparatusState(w,i,end).swing)
  const separation=Math.abs(pos(0)-pos(1)),centre=(pos(0)+pos(1))/2
  return separation<.40&&(!w.l2||(lane?centre<.035:centre>-.035))
 }
 if(w.kind==='exit')return lane===terminalLane(w)&&end<=w.times[0]+.5
 if(w.kind==='bypass'&&lane===1)return end<=10
 if(w.kind==='stage'){
  const second=t=>w.accept(phase(w,1,t,state.events),1,true)
  if(action==='finish')return second(end-.5)&&second(end)
  if(!w.accept(phase(w,0,start+.5),0,false)||!w.accept(phase(w,0,start+1),0,false))return false
  return !w.l2||lane===1||second(end-.5)&&second(end)
 }
 if(w.kind==='route'||w.family==='rail'){
  const checks=[end-.75,end-.5,end]
  if(w.l2&&w.family==='smoke')checks.push(start+.5)
  if(w.l2&&w.family==='garage')return checks.every(t=>q(t)<(lane?.76:.88))
  if(w.l2&&w.family==='collapse')return checks.every(t=>q(t)<.83)
  return checks.every(accept)
 }
 if(w.kind==='tools')return w.accept(q(end)*(state.tool===1?.91:1.08),lane,w.l2)
 if(w.kind==='cover')return accept(end)&&(state.covered===lane||end<=w.times[lane]+1.5)
 return accept(end)
}

// Continuous quantities sampled by the apparatus and the contact checks.
export function apparatusState(w,i,t,events=[]){
 const q=phase(w,i,t,events),other=phase(w,1-i,t,events)
 const arm=(i?Math.PI:0)+.97*Math.sin(3.2*(q-1))
 const swing=(i?-1:1)*(.22+.43*Math.cos((w.l2&&i?2.8:2.1)*(q-1)))
 return {q,foam:.16+.63*q,heat:q*.84,softness:q,water:.16+.64*q,
  stageGap:.45*Math.abs(1-q),arm,swing,
  temperature:1.30-.47*q,lightDose:.84*q,
  moisture:Math.max(0,1-.98*q),battery:1-q*.87,
  cupAngle:i*Math.PI+(q-1)*2.60,jet:Math.cos((q-1)*3+(i&&w.l2?.52:0)),
  flow:Math.max(0,1-Math.abs(q-1)*3.2),scanner:Math.cos((t-(i?10:6))*Math.PI/2),
  tooth:Math.sin((q-1)*4),drivenTooth:Math.sin((other-1)*3),
  floor:Math.max(0,.04+.56*q),front:q*7}
}
