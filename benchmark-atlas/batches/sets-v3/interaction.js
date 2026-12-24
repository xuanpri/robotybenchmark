// World-space grasp points are shared by the object meshes and the robot wrist.
import {stations,waters,flow,dominoPoint,aimYaw} from './geography'
import {motion,seatHeight,pickupKinds} from './rules'
const side=i=>i?1:-1
const clamp=x=>Math.max(-3,Math.min(3,x))
const mix=(a,b,f)=>a.map((v,i)=>v+(b[i]-v)*f)
const segment=(a,b,f)=>mix(a,b,Math.max(0,Math.min(1,f)))
export function targetBase(p,i,t){
 const k=p.kind,q=motion(p,i,t),phase=(t-1)/(p.arrivals[i]-1),z=-.2-1.65*i
 if(k==='forklift'||k==='traffic')return [clamp(q+.75)-1.08,.14,z]
 if(k==='rack')return [2.5*q,.14,z]
 if(k==='ferry')return [(i?1.9:-2.35)+1.05,-.30,-1.65+1.25*q]
 if(k==='parcel')return flow(i,q)
 if(k==='lift')return [side(i)*1.3,-.22+.56*q,z]
 if(k==='crate'){
  const bank=p.l2?i:p.flip,u=Math.max(-.25,Math.min(1.65,phase)),fork=Math.max(0,u-.58)
  return [-2.9+4.7*u+side(bank)*1.52*fork,-.31,-1.40+.32*Math.sin(2.6*u)+side(bank)*.66*fork]
 }
 if(k==='crop')return [side(i)*1.63,.46,i?-.46:-1.22]
 if(k==='carousel')return [2.03*Math.sin(q+i*2.6),seatHeight(p,i,t)-.30,-1.18+1.65*Math.cos(q+i*2.6)]
 if(k==='bottle')return [2.5*Math.cos(q+i*2.4),-.09,-1.62+1.22*Math.sin(q+i*2.4)]
 if(k==='transfer')return [clamp(q*1.6),-.31,z-.53]
 if(k==='tracer')return [clamp(q*1.75),.95,-.94-i*1.4]
 if(k==='walkway')return [clamp(q*1.6),-.21,z]
 if(k==='curtain')return [side(i)*1.45+.98*Math.cos(q*1.6),.14,z]
 if(k==='domino')return [0,.14,z]
 return [clamp(q*1.6),.14,z]
}
export function source(p,i,t){
 const [x,y,z]=targetBase(p,i,t)
 switch(p.kind){
 case 'rack':return [x-.12,y+.75,z+.06]
 case 'transfer':return [x+.32,y+.30,z]
 case 'carousel':return [x,y+.58,z]
 case 'curtain':return [side(i)*1.45,.62,z-.23]
 case 'crop':return [x,.85,z]
 case 'tracer':return [x,y+.14,z]
 default:return [x,y,z]
 }
}
export function receiver(p,i,t){
 if(p.kind==='parcel'||p.kind==='crop')return [2.45+side(i)*.35,.24,1.72]
 if(p.kind==='transfer'){const [x,y,z]=targetBase(p,i,t);return [-x+.35,y+.29,z-.63]}
 return [side(i)*2.55,.24,1.72]
}
function port(s){return s.route??0}
const rest=b=>[b[0]+.44,b[1]+.28,b[2]+.08]
export function pose(e,t){
 const p=e.p,k=p.kind
 const [view,work]=stations[k],firstYaw=aimYaw(view,[0,-1]),lastYaw=aimYaw(work,[work[0]+({parcel:-.12,crate:-.15,crop:-.16,domino:-.18,ferry:.42,rack:.32,traffic:.35,walkway:.50,carousel:.42}[k]??.32),work[1]-1.65]);
 let base=[view[0],0,view[1]],hand=rest(base),yaw=firstYaw,stroke=null,state=e.history[0]?.before??e.state(),loads=[null,null]
 for(const r of e.history){
  if(t<r.before.t)break
  const elapsed=r.after.t-r.before.t,f=Math.min(1,(t-r.before.t)/elapsed),now=r.before.t+f*elapsed
  const b0=base,h0=hand,old=r.before,a=r.a,valid=r.after.outcome!=='failure'&&r.after.outcome!=='timeout'
  let end=b0
  const i=/\d$/.test(a)?Number(a.at(-1)):(a==='release'?old.stored:a==='unload'?old.basket:a==='deliver'?old.held:k==='crate'?(old.cargo??0):port(old))
  if(a==='walk'){end=[work[0],0,work[1]];yaw=firstYaw+(lastYaw-firstYaw)*f}
  if(a.startsWith('route')){const offset=side(i)*.56;end=k==='crate'?[i?2.85:1.30,0,.73]:k==='ferry'?[i?1.9:-2.35,0,.72]:k==='domino'?[dominoPoint(i,10)[0]+.68,0,1.22+i*.55]:[work[0]+offset,0,work[1]+.1];yaw=lastYaw}
  if(a==='act'&&['traffic','forklift','lift','walkway','ferry'].includes(k)){
   const [x,y,z]=targetBase(p,i,now)
   const crossing=k==='traffic'||k==='forklift'
   const dest=crossing?[.75,0,z-1.18]:k==='ferry'?[i?1.9:-2.35,0,-.95]:k==='lift'?[x,0,z+.77]:[x,0,z+.06]
   end=valid?dest:mix(b0,dest,.6)
  }
  const grasp=a==='act'&&pickupKinds.has(k)||a.startsWith('pick')||a.startsWith('send')||a.startsWith('store')
  let item=null
  if(grasp){
   const start=source(p,i,now)
   const catchAt=source(p,i,r.after.t)
   const parcel=k==='parcel',crop=k==='crop'
   const dest=parcel?(a.startsWith('store')?[0,.25,1.62]:receiver(p,i,now)):crop?[side(i)*.42+.35,.64,catchAt[2]-.24]:start
   const progress=parcel||crop?Math.min(1,f/.48):f
   end=k==='crop'?[side(i)*.42,0,start[2]+.28]:[start[0],0,waters.includes(k)?Math.max(.53,start[2]+.76):start[2]+.76];base=segment(b0,end,progress)
   hand=segment(h0,start,progress)
   if((parcel||crop)&&f>=.48&&valid){
    const at=source(p,i,r.before.t+.48*elapsed),v=(f-.48)/.52
    base=mix(k==='crop'?[side(i)*.42,0,at[2]+.28]:[at[0],0,at[2]+.76],[dest[0]-.35,0,dest[2]+.52],v)
    item=mix(at,dest,v);item[1]+=.68*Math.sin(Math.PI*v)
    hand=item;loads[i]=item
   }
   stroke={a,f,i};state=f===1?r.after:old
  }else if(a==='deliver'||a==='unload'||a==='release'){
   const origin=loads[i]??source(p,i,r.before.t),dest=receiver(p,i,now)
   const u=Math.min(1,f/.80)
   base=segment(b0,[dest[0]+.85,0,waters.includes(k)?Math.max(.53,dest[2]+.35):dest[2]+.35],u)
   const parcel=mix(origin,dest,u);parcel[1]+=1.05*Math.sin(Math.PI*u)
   loads[i]=parcel;hand=segment(parcel,rest(base),(f-.80)/.20)
   stroke={a,f,i};state=f===1?r.after:old
  }else{
   base=mix(b0,end,f);hand=rest(base)
   if(a==='act'&&k==='domino'){const slot=dominoPoint(i,10);end=[slot[0]+.48,0,slot[2]+.88];base=mix(b0,end,f);hand=mix(h0,slot,f)}
   if(a==='act')stroke={a,f,i}
   state=f===1?r.after:old
  }
  if(k==='ferry'&&a==='act'){
   const pier=i?1.9:-2.35,boat=targetBase(p,i,now)
   const path=[b0,[pier,0,.65],[pier,0,-1.65],valid?[boat[0],0,boat[2]]:[pier,0,-1.65]]
   const seg=Math.min(2,Math.floor(f*3));base=mix(path[seg],path[seg+1],f*3-seg);hand=rest(base)
  }
  if(grasp&&f===1&&valid&&pickupKinds.has(k))loads[i]=hand
  if(f<1)break
 }
 return {base,hand,yaw,stroke,state,loads}
}
