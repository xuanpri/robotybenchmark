// Local physical fittings, driven only by the same pre-decision parameters as the equipment.
import {group,box,cyl,bar,mat} from '../assets/kit'
const tint=['orange','lake','brass']
function dial(parent,x,y,z,r,rim){
 const base=group(parent,x,y,z)
 const disc=(m,z,k,d)=>{const a=cyl(base,m,0,0,z,r*k,d);a.rotation.x=Math.PI/2;return a}
 disc('iron',0,1.08,.088);disc(rim,.047,1,.027);disc('milk',.066,.86,.018)
 for(let j=0;j<12;j++){
  const a=j*Math.PI/6
  const v=box(base,'teal',Math.sin(a)*r*.72,Math.cos(a)*r*.72,.079,r*.055,r*(j%3?.12:.21),.008)
  v.rotation.z=-a
 }
 const needle=group(base,0,0,.092)
 box(needle,'red',0,.33*r,0,.17*r,.82*r,.021)
 disc('iron',.114,.13,.023)
 return needle
}
export function slide(parent,x,y,z,width,face,accent='orange'){
 const frame=group(parent,x,y,z);frame.rotation.y=face
 const h=width*.36
 box(frame,'iron',0,0,0,width,h,.092,.025)
 box(frame,'milk',0,0,.049,width*.91,h*.72,.015)
 for(let j=-4;j<=4;j++)box(frame,'teal',j*width*.099,h*.22,.06,width*.019,h*(j%2?.13:.23),.01)
 const rail=box(frame,accent,0,-h*.08,.071,width*.78,h*.31,.02)
 const stop=box(frame,'ink',0,0,.087,width*.075,h*.78,.023)
 return u=>{rail.scale.x=width*.78*u;rail.position.x=(u-1)*width*.39;stop.position.x=(u-.5)*width*.78}
}
export function instruments(extra,s,n,tracks){
 if(![2,20,21,23,24,25,28,31].includes(s))return
 if(s===20){
  for(const x of [-1.05,1.65])bar(extra,'steel',[x,2.66,-.85],[x,1.85,-.85],.04)
  box(extra,'teal',-.07,1.88,-.85,3.72,.12,.16)
 }
 if(s===31){
  const x=-4.29
  for(const a of [x-.53,x+.53]){cyl(extra,'iron',a,2.01,.35,.068,4.02);cyl(extra,'teal',a,.12,.35,.17,.24)}
  box(extra,'teal',x,2.95,.34,1.19,2.43,.14,.05)
  box(extra,'oak',x,4.21,.34,1.34,.1,.44,.027)
 }
 for(let i=0;i<n;i++){
  const x=[-1.52,1.52,0][i]
  let move
  if(s===2){
   const a=dial(extra,x,.83,-.248,.218,'brass')
   bar(extra,'steel',[x,.83,-.56],[x,.83,-.25],.053)
   move=h=>a.rotation.z=2.25-4.5*h
  }else if(s===20){
   const xx=[-1.2,.72,-.24][i]
   box(extra,'steel',xx,1.76,-.85,.12,.27,.09)
   const sway=slide(extra,xx,1.58,-.87,.89,Math.PI,tint[i])
   const lift=slide(extra,xx,1.235,-.87,.89,Math.PI,tint[i])
   move=(h,t,u)=>{sway(h);lift((u+.44)/1.2)}
  }else if(s===21){
   const xx=[-.74,1.42,.34][i],z=i===2?1.46:-.42
   box(extra,'steel',xx,2.46,z,.12,.23,.44)
   move=slide(extra,xx,2.48,z+.244,i===2?.57:.78,0,tint[i])
  }else if(s===23){
   const w=i===2?.79:1.32
   box(extra,'iron',x,.55,-.355,w,.41,.14,.025)
   const sample=box(extra,'brass',x,.55,-.27,w*.84,.25,.044,.012)
   sample.material=mat('brass').clone()
   for(const d of [-1,1])box(extra,'steel',x+d*w*.42,.55,-.24,.06,.29,.056)
   move=h=>sample.material.color.setHSL(.015+.125*h,.92,.18+.63*h)
  }else if(s===24){
   const z=i===2?.24:-.32
   box(extra,'steel',x,.31,z-.115,.19,.18,.26)
   move=slide(extra,x+(i===0?.15:0),.31,z+.04,i===2?.82:.98,.29)
  }else if(s===25){
   if(i!==2)continue
   const g=group(extra,.25,.99,.44)
   box(g,'teal',0,-.085,-.31,.36,.136,1.13)
   box(g,'teal',0,.064,0,.34,.076,.76,.03)
   box(g,'ink',0,.107,0,.205,.026,.66)
   const key=box(g,'milk',0,.151,0,.275,.088,.245,.02)
   box(key,'orange',0,.046,0,.152,.018,.20)
   move=h=>key.position.z=h>.5?-.202:.202
  }else if(s===28){
   const shade=group(extra,x,2.27,-.16)
   for(const side of [-1,1])bar(shade,'steel',[side*.56,0,0],[side*.56,.27,-.88],.022)
   cyl(shade,'teal',0,0,0,.066,1.23).rotation.z=Math.PI/2
   const panel=box(shade,'linen',0,0,0,1.03,.3,.021)
   const hem=box(shade,'oak',0,0,.005,1.09,.054,.044)
   move=h=>{const drop=.226+.53*h;panel.scale.y=drop;panel.position.y=-drop/2;hem.position.y=-drop}
  }else{
   const a=dial(extra,-4.29,3.71-.76*i,.46,.338,['orange','lake','#8970a6'][i])
   move=(h,t)=>a.rotation.z=h*6+t*.5
  }
  tracks.push((w,j,t)=>move(w.a[i][2],t,w.frames[j][i]))
 }
}
