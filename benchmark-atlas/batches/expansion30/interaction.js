// World-space grasp points are shared by the object meshes and the robot wrist.
import {motion,seatHeight,pickupKinds} from './rules'
const side=i=>i?1:-1
const clamp=x=>Math.max(-3,Math.min(3,x))
const mix=(a,b,f)=>a.map((v,i)=>v+(b[i]-v)*f)
const segment=(a,b,f)=>mix(a,b,Math.max(0,Math.min(1,f)))
export function targetBase(p,i,t){
 const k=p.kind,q=motion(p,i,t),phase=(t-1)/(p.arrivals[i]-1),z=-.2-1.65*i
 if(k==='forklift'||k==='traffic')return [clamp(q+.75)-1.08,.14,z]
 if(k==='rack'||k==='ferry')return [2.5*q,.14,z]
 if(k==='lift')return [side(i)*1.3,1+.48*i+.82*q,z]
 if(k==='crate')return [clamp(q*1.6),.14,z+.55*Math.sin((p.l2?side(i):side(p.flip))*phase)]
 if(k==='crop')return [side(i)*1.4,.14,z]
 if(k==='carousel'||k==='bottle')return [side(i)*1.55+.87*Math.sin(q),k==='carousel'?seatHeight(p,i,t)-.45:.16,z+.52*Math.cos(q)]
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
 case 'curtain':return [side(i)*1.45,.29,z-.23]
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
const rest=b=>[b[0],b[1]+.49,b[2]-.48]
export function pose(e,t){
 const p=e.p,k=p.kind
 let base=[0,0,2.25],hand=rest(base),yaw=0,stroke=null,state=e.history[0]?.before??e.state(),loads=[null,null]
 for(const r of e.history){
  if(t<r.before.t)break
  const elapsed=r.after.t-r.before.t,f=Math.min(1,(t-r.before.t)/elapsed),now=r.before.t+f*elapsed
  const b0=base,h0=hand,old=r.before,a=r.a,valid=r.after.outcome!=='failure'&&r.after.outcome!=='timeout'
  let end=b0
  const i=/\d$/.test(a)?Number(a.at(-1)):(a==='release'?old.stored:a==='unload'?old.basket:a==='deliver'?old.held:k==='crate'?(old.cargo??0):port(old))
  if(a==='walk'){end=[0,0,1.9];yaw=Math.PI*f}
  if(a.startsWith('route'))end=[side(i)*1.35,0,1.6]
  if(a==='act'&&['traffic','forklift','lift','walkway','ferry'].includes(k)){
   const [x,y,z]=targetBase(p,i,now)
   const crossing=k==='traffic'||k==='forklift'
   const dest=crossing?[.75,0,z-1.18]:[x,(k==='lift'||k==='walkway'?y+.22:y+.30),z+.06]
   end=valid?dest:mix(b0,dest,.6)
  }
  const grasp=a==='act'&&pickupKinds.has(k)||a.startsWith('pick')||a.startsWith('send')||a.startsWith('store')
  let item=null
  if(grasp){
   const start=source(p,i,now)
   const catchAt=source(p,i,r.after.t)
   const parcel=k==='parcel',crop=k==='crop'
   const dest=parcel?(a.startsWith('store')?[0,.25,1.62]:receiver(p,i,now)):crop?[catchAt[0]+.48,.64,catchAt[2]+.60]:start
   const progress=parcel||crop?Math.min(1,f/.48):f
   end=[start[0],0,start[2]+.76];base=segment(b0,end,progress)
   hand=segment(h0,start,progress)
   if((parcel||crop)&&f>=.48&&valid){
    const at=source(p,i,r.before.t+.48*elapsed),v=(f-.48)/.52
    base=mix([at[0],0,at[2]+.76],[dest[0]-.35,0,dest[2]+.52],v)
    item=mix(at,dest,v);item[1]+=.68*Math.sin(Math.PI*v)
    hand=item;loads[i]=item
   }
   stroke={a,f,i};state=f===1?r.after:old
  }else if(a==='deliver'||a==='unload'||a==='release'){
   const origin=loads[i]??source(p,i,r.before.t),dest=receiver(p,i,now)
   const u=Math.min(1,f/.80)
   base=segment(b0,[dest[0]+.85,0,dest[2]+.35],u)
   const parcel=mix(origin,dest,u);parcel[1]+=1.05*Math.sin(Math.PI*u)
   loads[i]=parcel;hand=segment(parcel,rest(base),(f-.80)/.20)
   stroke={a,f,i};state=f===1?r.after:old
  }else{
   base=mix(b0,end,f);hand=rest(base)
   if(a==='act'&&k==='domino'){const z=targetBase(p,i,now)[2];end=[.9,0,z+.78];base=mix(b0,end,f);hand=mix(h0,[.95,.16,z],f)}
   if(a==='act')stroke={a,f,i}
   state=f===1?r.after:old
  }
  if(grasp&&f===1&&valid&&pickupKinds.has(k))loads[i]=hand
  if(f<1)break
 }
 return {base,hand,yaw,stroke,state,loads}
}
