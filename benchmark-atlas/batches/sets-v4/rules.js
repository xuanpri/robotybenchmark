// Geometry units are metres; time and high-level action durations are integral seconds.
import {mixture} from './tracer'
import {sustainedOpening} from './shutters'
import {stationary} from './geography'
export const sites={
 '07':['forklift','物流仓 · 交叉口',['西配送通道','东配送通道'],'推车过路口'],
 '08':['rack','物流仓 · 往返货架',['近端取货口','远端取货口'],'伸钩取货'],
 '09':['lift','装卸站 · 升降台',['底层装卸口','上层装卸口'],'推车对接'],
 '10':['parcel','物流仓 · 包裹合流',['甲带','乙带'],'导入接收筐'],
 '12':['traffic','城区 · 过街点',['西斑马线','东斑马线'],'推车过街'],
 '14':['walkway','换乘站 · 移动步道',['上游接驳点','下游接驳点'],'步入平台'],
 '17':['crate','港区 · 支流接收岸',['西岸','东岸'],'打捞货箱'],
 '18':['ferry','港区 · 渡船',['西码头','东码头'],'上船换乘'],
 '20':['transfer','港区 · 双船交接',['船头','船尾'],'搬运货箱'],
 '30':['crop','农场 · 采收区',['西区','东区'],'采收'],
 '32':['carousel','乐园 · 旋转木马',['低位取物口','高位取物口'],'接取物品'],
 '35':['bottle','乐园 · 漂流瓶',['西侧支流','东侧支流'],'套瓶'],
 '39':['curtain','住宅 · 双层帘',['西取物口','东取物口'],'伸手取物'],
 '46':['domino','实验室 · 骨牌链',['左支隔断槽','右支隔断槽'],'插入隔断'],
 '52':['tracer','实验室 · 延迟回路',['短回路','长回路'],'取样']
}
export const pickupKinds=new Set(["rack","crate","carousel","bottle","curtain","tracer","transfer"])
export function parameters(id,seed){
 const [site,level]=id.split('-L'),l2=level==='2',kind=sites[site][0],flip=seed%2,g=seed>>1
 const drift=[0,.08,-.08,.14][g]
 let arrivals=[5+drift,7.9+drift],deadline=10
 if(['parcel','crop'].includes(kind)){arrivals=[5+drift,(kind==='crop'&&l2?9:7)+drift];deadline=11}
 else if(kind==='domino'){arrivals=[6.6+drift,13.5+drift];deadline=10}
 else if(kind==='crate'){arrivals=[(l2?6:5)+drift,7.8+drift];deadline=9}
 else if(l2&&kind==='tracer'){arrivals=[6+drift,7.2+drift];deadline=9}
 else if(l2){arrivals=[6+drift,12.8+drift];deadline=9}
 if(flip)arrivals.reverse()
 if(kind==='crop'){arrivals[1]+=1;deadline+=2}
 return {id,kind,l2,seed,flip,drift,arrivals,workDeadline:deadline,deadline:deadline+(pickupKinds.has(kind)?2:0)}
}
export function motion(p,i,t){
 // All paired worlds pass the same reference marks at the second observation.
 const u=(t-1)/(p.arrivals[i]-1),a=Math.PI*(u-1)*.48
 switch(p.kind){
 case 'lift':case 'rack':case 'ferry':case 'curtain': return Math.sin(a)
 case 'carousel':case 'bottle':return a
 case 'crop':return u-1 // ripeness relative to picking maturity
 case 'forklift':case 'traffic':return 3*(u-1) // convoy gap centre relative to crossing
 default:return u-1
 }
}
const side=a=>Number(a.at(-1))
export function label(id,a){
 const [site]=id.split('-'),[, ,places,verb]=sites[site],i=side(a)
 if(id==='52-L2'){
  const title={route0:'近管阀半开',route1:'远管阀半开',act:'从共用出口接取等量混合液',deliver:'将样杯放入绿色比色环'}
  if(title[a])return title[a]
 }
 if(a==='observe')return '观察 1 秒'
 if(a==='walk')return ({'07':'推车到配送巷口','09':'推到装货门','12':'沿人行道推向坡口','14':'沿换乘廊前行','17':'沿干岸前往下游','18':'下坡进入登乘廊','20':'前往岸吊操纵位','30':'在集货口领取空筐'})[site]
 if(a==='wait')return '等待 / 再观察'
 if(a==='deliver')return site==='20'?'把货箱放到接收船':'把取得的物品放入接收筐'
 if(a==='unload')return '返回集货位卸筐'
 if(a==='release')return '释放暂存件'
 if(a.startsWith('cargo'))return '追踪'+['橙箱','蓝箱'][i]
 if(a.startsWith('store'))return '将'+places[i]+'包裹移入暂存格'
 if(a.startsWith('send'))return '将'+places[i]+'包裹导入接收筐'
 if(a.startsWith('pick'))return '前往'+places[i]+'采收'
 if(a.startsWith('route'))return '前往'+places[i]
 return verb
}
export function initial(){return {t:0,phase:'start',route:null,cargo:null,held:null,delivered:null,stored:null,sent:[],picked:[],basket:null,outcome:'running'}}
export function legal(p,s){
 if(s.outcome!=='running')return []
 if(s.held!==null)return ['deliver']
 if(s.phase==='start')return ['observe']
 if(s.phase==='seen')return ['walk']
 if(p.kind==='parcel'){
  const available=[0,1].filter(i=>!s.sent.includes(i)&&s.stored!==i)
  if(p.l2&&s.stored===null&&!s.sent.length)return ['wait',...available.map(i=>'store'+i)]
  return ['wait',...available.map(i=>'send'+i),...(p.l2&&s.stored===null?available.map(i=>'store'+i):[]),...(s.stored!==null?['release']:[])]
 }
 if(p.kind==='crop')return ['wait',...(s.basket===null?[0,1].filter(i=>!s.picked.includes(i)).map(i=>'pick'+i):['unload'])]
 if(p.kind==='crate'&&p.l2&&s.cargo===null)return ['wait','cargo0','cargo1']
 if((p.l2||p.kind==='crate')&&s.route===null)return ['wait','route0','route1']
 return ['wait','act']
}
export function duration(p,s,a){
 if(p.kind==='crop'&&a==='pick1')return 3
 if(a==='deliver'||a==='walk'||a.startsWith('pick')||a==='unload')return 2
 if(a.startsWith('route'))return p.kind==='crate'?1:1+side(a)
 if(a==='act'&&!p.l2&&['traffic','forklift','walkway','ferry','transfer','domino'].includes(p.kind))return 2
 return 1
}
function contact(p,i,t){return Math.abs(motion(p,i,t))<= (['traffic','forklift'].includes(p.kind)?.55:.19)}
export function next(p,prev,a){
 if(!legal(p,prev).includes(a))throw Error('Illegal command '+a)
 const s={...prev,sent:[...prev.sent],picked:[...prev.picked]},dt=duration(p,s,a),end=s.t+dt
 s.t=Math.min(end,p.deadline)
 if(end>(a==='deliver'?p.deadline:p.workDeadline)){s.outcome='timeout';return s}
 const i=side(a),fast=p.arrivals[0]<p.arrivals[1]?0:1
 function finish(ok){s.outcome=ok?'success':'failure'}
 if(a==='observe')s.phase=stationary.has(p.kind)&&!p.approach?'work':'seen'
 else if(a==='walk')s.phase='work'
 else if(a.startsWith('route'))s.route=i
 else if(a.startsWith('cargo'))s.cargo=i
 else if(a.startsWith('pick')){
  if(!contact(p,i,end))finish(false)
  else {s.picked.push(i);if(!p.l2)finish(i===fast);else s.basket=i}
 }else if(a==='unload'){s.basket=null;if(s.picked.length===2)finish(true)}
 else if(a.startsWith('send')||a.startsWith('store')){
  if(!contact(p,i,end))finish(false)
  else if(a.startsWith('store'))s.stored=i
  else {s.sent.push(i);if(!p.l2)finish(i===fast);else if(i!==s.sent.length-1)finish(false);else if(s.sent.length===2)finish(true)}
 }else if(a==='release'){s.sent.push(s.stored);s.stored=null;if(s.sent.at(-1)!==s.sent.length-1)finish(false);else if(s.sent.length===2)finish(true)}
 else if(a==='deliver'){s.delivered=s.held;s.held=null;finish(true)}
 else if(a==='act'){
  const lane=s.route??0
  if(p.kind==='domino')finish(end<p.arrivals[lane]&&(!p.l2||p.arrivals[1-lane]>p.deadline))
  else if(p.kind==='crate'){
   const box=p.l2?s.cargo:0
   const bank=p.l2?box: p.flip
   finish(lane===bank&&(!p.l2||box===fast)&&contact(p,box,end))
  }else if(p.kind==='tracer'&&p.l2){
   s.sample=mixture(p,lane,end)
   finish(s.sample.match)
  }else if(p.kind==='curtain'&&p.l2){
   const aperture=sustainedOpening(p,lane,prev.t,end)
   finish(aperture.outer&&aperture.inner)
  }else if(['forklift','traffic','curtain'].includes(p.kind)){
   // The cart/hand must fit throughout the crossing, with a finite usable interval.
   const width=p.kind==='curtain'?.44:.91
   finish([prev.t,(prev.t+end)/2,end].every(t=>Math.abs(motion(p,lane,t))<=width))
  }else if(p.kind==='carousel'&&p.l2){
   const seat=seatHeight(p,lane,end),port=lane?1.55:.85
   finish(contact(p,lane,end)&&Math.abs(seat-port)<.22)
  }else finish(contact(p,lane,end))
 }
 if(a==='act'&&s.outcome==='success'&&pickupKinds.has(p.kind)){s.held=p.kind==='crate'?(s.cargo??0):(s.route??0);s.outcome='running'}
 if(s.outcome==='running'&&s.held===null&&end>=p.workDeadline)s.outcome='timeout'
 return s
}

export function seatHeight(p,i,t){return (i?1.55:.85)+.42*Math.sin(motion(p,i,t)*(i?2:3))}
