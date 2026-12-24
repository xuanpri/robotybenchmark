// World-space grasp points are shared by the object meshes and the robot wrist.
import {stations,stationary,flow,dominoPoint,aimYaw} from './geography'
import {cupRack,spout} from './tracer'
import {motion,seatHeight,pickupKinds} from './rules'
const side=i=>i?1:-1
const clamp=x=>Math.max(-3,Math.min(3,x))
const mix=(a,b,f)=>a.map((v,i)=>v+(b[i]-v)*f)
const segment=(a,b,f)=>mix(a,b,Math.max(0,Math.min(1,f)))
// Both pickup positions ride one hull. Bow and stern share its translation and heading.
export function barge(p,t,receiving){
 const a=motion(p,0,t),b=p.l2?motion(p,1,t):a,sign=receiving?-1:1
 return {x:sign*clamp(.72*(a+b)),z:receiving?-2.64:-1.18,yaw:sign*.12*Math.tanh(a-b)}
}
function cargoSeat(p,i,t,receiving){
 const boat=barge(p,t,receiving),offset=p.l2?(i?1.22:-1.22):0
 return [boat.x+offset*Math.cos(boat.yaw),.035,boat.z-offset*Math.sin(boat.yaw)]
}
export function targetBase(p,i,t){
 const k=p.kind,q=motion(p,i,t),phase=(t-1)/(p.arrivals[i]-1),z=-.2-1.65*i
 // The eastbound car enters downstream of the western zebra crossing.
 if(k==='traffic'&&p.parallelLanes&&i===1)return [Math.min(5.00,1.96+.90*Math.max(0,q+3.7)),0,-1.98]
 if(k==='traffic'&&p.parallelLanes&&i===0)return [clamp(q+.75)-2.04,0,-.87]
 if(k==='forklift'||k==='traffic')return [clamp(q+.75)-1.08+(i?2.21:0),0,z-(p.parallelLanes?(i?.13:.67):0)]
 if(k==='rack')return [2.5*q,.14,z]
 if(k==='ferry')return [(i?1.9:-2.35)+2.03,-.30,-1.65+1.25*q]
 if(k==='parcel')return flow(i,q)
 if(k==='lift')return [side(i)*1.3,-.22+.56*q+i*.44,z]
 if(k==='crate'){
  const bank=p.l2?i:p.flip,u=Math.max(-.25,Math.min(1.65,phase)),fork=Math.max(0,u-.58)
  return [-2.9+4.7*u+side(bank)*1.52*fork,-.31,-1.40+.32*Math.sin(2.6*u)+side(bank)*.66*fork+(p.parallelLanes?side(i)*.39:0)]
 }
 if(k==='crop')return [side(i)*1.63,.46,i?-.46:-1.22]
 if(k==='carousel')return [2.03*Math.sin(q*3.20+i*1.06),seatHeight(p,i,t)-.30,-1.18+1.65*Math.cos(q*3.20+i*1.06)]
 if(k==='bottle')return bottlePoint(i,q)
 if(k==='transfer')return [clamp(q*1.6),-.31,z-.53]
 if(k==='tracer')return tubePoint(i,q)
 if(k==='walkway')return [clamp(q*1.6),-.21+i*.34,z]
 if(k==='curtain')return [side(i)*1.45+.78*Math.cos(q*2.4),.14,-.2]
 if(k==='domino')return [0,.14,z]
 return [clamp(q*1.6),.14,z]
}
export function source(p,i,t){
 const [x,y,z]=targetBase(p,i,t)
 switch(p.kind){
 case 'rack':return [x-.12,y+.75,z+.06]
 case 'transfer':return cargoSeat(p,i,t,false)
 case 'carousel':return [x+.12,y+.54,z+.18]
 case 'curtain':return [side(i)*1.45,.80,-.69]
 case 'crop':return [x,.85,z]
 case 'tracer':return p.l2?spout:[1.55,.93,-.94-i*1.4]
 default:return [x,y,z]
 }
}
export function basketSite(kind,i,id){
 if(id==='39-L2')return [.33,2.16]
 if(id==='52-L2')return [3.11,1.57]
 const places={rack:[-.85,1.54],carousel:[1.02,2.12],bottle:[3.55,.72],curtain:[0,1.25],tracer:[2.15,1.50]}
 return places[kind]??[side(i)*2.55,1.72]
}
export function receiver(p,i,t){
 if(p.kind==='crate'&&p.parallelLanes)return [3.96,.19,2.05]
 if(p.kind==='parcel')return [3.44+(p.l2?-.38*side(i):0),.47,-.60]
 if(p.kind==='crop')return [2.45+side(i)*.35,.24,1.72]
 if(p.kind==='transfer')return cargoSeat(p,i,t,true)
 const [x,z]=basketSite(p.kind,i,p.id);return [x,.24,z]
}
// Follow each connected path at constant speed, including intermediate corners.
export function follow(points,u){
 const distances=points.slice(1).map((b,i)=>Math.hypot(...b.map((n,j)=>n-points[i][j])))
 let d=Math.max(0,Math.min(1,u))*distances.reduce((a,b)=>a+b,0)
 for(let i=0;i<distances.length;i++){if(d<=distances[i]&&distances[i])return mix(points[i],points[i+1],d/distances[i]);d-=distances[i]}
 return points.at(-1)
}
export function bottlePoint(i,q){
 const bends=[[-3.75,-.08,i?-1.39:-.61],[-2.65,-.08,i?-1.84:-1.06],[-1.45,-.08,i?-3.05:-2.47],[1.24,-.08,i?-3.05:-2.47],[2.44,-.08,i?-1.65:-.52],[3.63,-.08,-1.0]]
 return follow(bends,(q+1.82)/2.23)
}
export function tubePoint(i,q){
 const z=-.94-i*1.4
 return follow([[-3,.98,z],[-1.18,.98,z],[-.57,1.32,z],[.55,1.32,z],[.55,.98,z],[1.55,.98,z],[2.42,.98,z]],(q+1.3)/1.55)
}
const rest=b=>[b[0]+.32,b[1]+.52,b[2]-.27]
const xyz=([x,z])=>[x,0,z]
function route(k,i,work){
 switch(k){
 case 'forklift':case 'traffic':return [i?2.96:.75,0,1.42]
 case 'rack':return [i?1.04:0,0,.94]
 case 'lift':return [i?1.3:-1.3,i*.44,i?-.89:.85]
 case 'walkway':return [i?1.55:-.15,i*.34,.84]
 case 'crate':return [i?2.85:1.3,0,.87]
 case 'ferry':return [i?1.90:-2.35,0,1.10]
 case 'transfer':return [i?1.65:-1.05,0,.90]
 case 'carousel':return [i?1.9:0,0,i?1.18:1.68]
 case 'bottle':return [i?3.10:2.25,0,.80]
 case 'curtain':return [i?1.45:-1.45,0,1.08]
 case 'domino':return [i?1.55:.75,0,1.12]
 case 'tracer':return [i?2.20:1.1,0,1.17]
 default:return xyz(work)
 }
}
export function pose(e,t){
 const p=e.p,k=p.kind,[view,work]=stations[k]
 let base=[p.approach?view[0]-1.1:view[0],k==='ferry'?.48:0,view[1]],hand=rest(base),state=e.history[0]?.before??e.state(),stroke=null
 const loads=[null,null]
 const outlook={parcel:[-2.06,.75,-.83],rack:[-2.3,.78,-1.03],crate:[-2.55,.30,-1.35],curtain:[-1.45,.92,-.2],bottle:[-2.90,.25,-1.5],tracer:[-2.3,1,-1.50],domino:[-1.75,1.12,-.64],forklift:[-3,.73,-1.16],traffic:[-3,.73,-1.16]}
 let gaze=outlook[k]??[0,.7,-1.06]
 for(const r of e.history){
  if(t<=r.before.t&&r.before.t>0)break
  const a=r.a,old=r.before,f=Math.min(1,(t-old.t)/(r.after.t-old.t)),now=old.t+(r.after.t-old.t)*f
  const i=/[01]$/.test(a)?+a.at(-1):a==='release'?old.stored:a==='unload'?old.basket:a==='deliver'?old.held:k==='crate'?(old.cargo??0):(old.route??0)
  const b=base,h=hand
  const valid=!['failure','timeout'].includes(r.after.outcome)
  if(a==='walk'){
   const via={forklift:[.75,0,2.8],traffic:[.75,0,2.45],crate:[-.60,0,1.38],ferry:[-1.6,0,2.85],transfer:[-1.05,0,1.29],lift:[-1.3,0,2.6]}
   base=follow([b,...(via[k]?[via[k]]:[]),xyz(work)],f);hand=rest(base)
  }else if(a.startsWith('route')){
   const end=route(k,i,work),via=k==='lift'&&i?[[2.54,0,1.25],[2.54,.44,-.89]]:k==='ferry'?[[end[0],0,b[2]]]:k==='walkway'&&i?[[0,0,.84]]:[]
   base=follow([b,...via,end],f);hand=rest(base)
   if(p.id==='52-L2')hand=segment(hand,[i?2.17:1.05,.92,.51],Math.max(0,3*f-2))
  }else if(a==='act'&&['forklift','traffic','lift','walkway','ferry'].includes(k)){
   const [x,y,z]=targetBase(p,i,now)
   if(k==='ferry'){const pier=i?1.90:-2.35;base=valid?follow([b,[pier,0,.95],[pier,0,-1.65],[pier+.96,0,-1.65],[x,.019,-1.65],[x,.019,z]],f):follow([b,[pier,0,.95],[pier,0,-1.65]],f)}
   else if(k==='lift')base=segment(b,[x,y+.22,z],f)
   else if(k==='walkway')base=follow([b,[b[0],b[1],i?-1.51:.28],[x,i*.34,z]],f)
   else if(k==='traffic'&&p.parallelLanes&&!valid)base=b
   else base=segment(b,[b[0],0,-2.97],valid?f:f*.55)
   hand=rest(base);stroke={a,f,i}
  }else if(a.startsWith('pick')){
   const src=source(p,i,now),outside=side(i)*2.98
   base=follow([b,[b[0],0,1.16],[outside,0,1.16],[outside,0,src[2]]],Math.min(1,f/.6))
   const basket=[base[0]+.35,.73,base[2]-.52]
   hand=f<.6?rest(base):f<.8?segment(rest(base),src,(f-.6)/.2):segment(src,basket,(f-.8)/.2)
   if(f>=.8&&valid)loads[i]=hand
   stroke={a,f,i}
  }else if(a==='unload'){
   const dest=receiver(p,i,now)
   base=follow([b,[b[0],0,1.16],[1.48,0,1.16],[1.48,0,1.78]],Math.min(1,f/.8))
   const basket=[base[0]+.35,.73,base[2]-.52]
   hand=segment(basket,dest,(f-.8)/.2);loads[i]=hand;stroke={a,f,i}
  }else if(a.startsWith('send')||a.startsWith('store')||a==='release'){
   hand=segment(h,[.54,.94,.35],Math.min(1,f*4))
   const start=a==='release'?loads[i]:source(p,i,old.t)
   const dest=a.startsWith('store')?[.05,.49,1.62]:receiver(p,i,now)
   loads[i]=follow([start,[.52,.74,-.60],dest],f);stroke={a,f,i}
  }else if(k==='transfer'&&a==='act'){
   const src=source(p,i,now)
   hand=segment([src[0],2.22,src[2]],[src[0],src[1]+.515,src[2]],f)
   if(valid&&f===1)loads[i]=src
   stroke={a,f,i}
  }else if(k==='transfer'&&a==='deliver'){
   const src=source(p,i,now),dest=receiver(p,i,now),clear=1.12
   let pos
   if(f<.30)pos=segment(src,[src[0],clear,src[2]],f/.30)
   else if(f<.73)pos=segment([src[0],clear,src[2]],[dest[0],clear,dest[2]],(f-.30)/.43)
   else pos=segment([dest[0],clear,dest[2]],dest,(f-.73)/.27)
   loads[i]=pos;hand=[pos[0],pos[1]+.515,pos[2]];stroke={a,f,i}
  }else if(k==='crate'&&p.parallelLanes&&a==='act'){
   const cargo=source(p,i,now)
   hand=segment([cargo[0],2.16,cargo[2]],[cargo[0],cargo[1]+.61,cargo[2]],f)
   if(valid&&f===1)loads[i]=cargo
   stroke={a,f,i}
  }else if(k==='crate'&&p.parallelLanes&&a==='deliver'){
   const src=loads[i],dest=receiver(p,i,now)
   // Tow out from the bridge before hoisting. Cross the quay edge above the winches.
   const loc=follow([src,[3.96,src[1],src[2]],[3.96,1.85,src[2]],[3.96,1.85,dest[2]],dest],f)
   loads[i]=loc;hand=[loc[0],loc[1]+.61,loc[2]];stroke={a,f,i}
  }else if(k==='tracer'&&p.l2&&a==='act'){
   const rack=cupRack(i)
   hand=f<.25?segment(h,rack,f*4):follow([rack,[rack[0],.97,.44],[spout[0],.97,.13],spout],(f-.25)*2)
   if(f>=.25)loads[i]=hand
   stroke={a,f,i}
  }else if(k==='curtain'&&p.l2&&a==='act'){
   const box=source(p,i,now),lip=[box[0],.86,.36]
   if(valid){
    hand=f<.30?segment(h,lip,f/.30):f<.60?segment(lip,box,(f-.30)/.30):segment(box,lip,(f-.60)/.40)
    if(f>=.6)loads[i]=hand
   }else hand=segment(h,lip,f)
   stroke={a,f,i}
  }else if(a==='act'){
   const dest=k==='domino'?segment(dominoPoint(i,9),dominoPoint(i,10),.5):source(p,i,now)
   hand=segment(h,dest,f)
   if(valid&&f===1&&pickupKinds.has(k))loads[i]=hand
   stroke={a,f,i}
  }else if(a==='deliver'&&(p.id==='39-L2'||p.id==='52-L2')){
   const dest=receiver(p,i,now),src=loads[i]??h
   const path=k==='curtain'?[[.32,1.02,.49],[.32,1.02,1.90]]:[[2.98,1.04,.15],[3.11,1.01,1.45]]
   hand=follow([src,...path,dest],f);loads[i]=hand;stroke={a,f,i}
  }else if(a==='deliver'){
   const dest=receiver(p,i,now),src=loads[i]??h
   const mounted=stationary.has(k)||k==='transfer'
   if(!mounted)base=follow([b,[b[0],0,1.32],[dest[0]+.75,0,1.32]],f)
   hand=segment(src,dest,f);hand[1]+=.58*Math.sin(Math.PI*f);loads[i]=hand;stroke={a,f,i}
  }
  if(a==='act'&&['forklift','traffic','lift','walkway','ferry'].includes(k)){
   gaze=k==='ferry'?[base[0]+.85,.61,-1.7]:[base[0],.75,base[2]-2.45]
  }else if(a==='act'||a==='deliver'||a.startsWith('pick'))gaze=hand
  else if(a==='walk'&&!stationary.has(k))gaze=k==='ferry'?[-2.35,.9,.42]:[base[0],.75,base[2]-2.45]
  if(k==='forklift'&&a.startsWith('route'))gaze=segment(gaze,[base[0],.85,base[2]-.33],f*2)
  if(k==='transfer'&&a==='walk')gaze=segment(gaze,[.76,.93,1.58],(f-.36)/.49)
  if(k==='walkway'&&a==='walk')gaze=segment(gaze,[.40,1.06,1.94],(f-.35)/.50)
  state=f===1?r.after:old
  if(f<1)break
 }
 return {base,hand,gaze,yaw:aimYaw([base[0],base[2]],[gaze[0],gaze[2]]),stroke,state,loads}
}
