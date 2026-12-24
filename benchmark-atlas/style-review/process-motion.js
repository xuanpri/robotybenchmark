import {clamp,mix,phase} from '../batches/completion/tasks'
import {group,box,cyl,bar,oval,ring} from '../assets/kit'
const lerp=(a,b,f)=>a.map((x,i)=>mix(x,b[i],clamp(f)))
// Ground clearances are measured from the apparatus front edge, in world metres.
const aisle={press:.68,forge:.47,arms:.60,gear:.61,orchard:.56,pinball:.69,feeder:.73,power:.80,pendulum:.44,coaster:.69,fluid:.57,queue:1.08}
export function garageDeck(x,z){
 if(Math.abs(Math.abs(x)-1.52)>.68||z>-.17)return 0
 if(z>-.65)return .145*clamp((-.17-z)/.48)
 return .145+.58*clamp((-.65-z)/2.27)
}
export function servicePose(w,a,f,base,tip,aim,from,oldtip,port,station,route,plan){
 const k=w.family
 if(k in aisle&&['left','right','finish','trigger'].includes(a)){
  const end=[port[0],0,Math.max(aisle[k],port[2]+.51)]
  base=route([from,[from[0],0,1.75],[end[0],0,1.75],end],clamp(f/.77))
  tip=lerp([base[0]+.22,.70,base[2]-.20],port,(f-.65)/.35);aim=lerp(aim,port,f)
 }
 if(k in aisle&&a==='deliver'&&['press','power','gear','pendulum','arms','queue','coaster','pinball','fluid','feeder'].includes(k)){
  base=from
  const sitePort=k==='power'?[port[0],1.15,port[2]]:port
  tip=lerp(oldtip,sitePort,f);aim=lerp(aim,sitePort,f)
 }
 if(['fluid','feeder','coaster','pinball'].includes(k)&&a==='deliver'){
  base=route([from,[from[0],0,1.73],[station[0],0,1.73],station],clamp((f-.19)/.57))
  const counter=plan.point([2.85,k==='fluid'?.78:k==='feeder'?.16:.92,2.96])
  tip=lerp(lerp(oldtip,[base[0]+.13,.86,base[2]-.35],f/.20),counter,(f-.70)/.30)
  aim=lerp(port,tip,clamp(f/.25))
 }
 if(k==='forge'&&a==='deliver'){
  const die=[-2.93,.90,.86]
  base=route([from,[from[0],0,1.83],[-2.93,0,1.83]],f)
  tip=lerp([base[0]+.19,1.03,base[2]-.39],die,(f-.68)/.32);aim=lerp(aim,die,f)
 }
 if(['spray','swing'].includes(k)&&['left','right','finish','deliver'].includes(a)){
  // Cross the moving stream or pendulum plane beside its fixed mast.
  const side=port[0]+(port[0]<0?.74:-.74)
  const end=[side,0,a==='deliver'?-2.12:(a==='right'?.45:-1.29)]
  base=a==='deliver'?lerp(from,[from[0],0,-2.12],f):route([from,[from[0],0,1.54],[side,0,1.54],end],f)
  tip=[base[0],.62,base[2]-.48];aim=[base[0],.57,base[2]-.92]
 }
 if(k==='collapse'&&['left','right','deliver'].includes(a)){
  if(a==='deliver')base=lerp(from,[from[0],0,-3.03],f)
  else base=route([from,[from[0],0,1.61],[port[0],0,1.61],[port[0],0,-2.85]],f)
  tip=[base[0],.53,base[2]-.42];aim=[base[0],.45,base[2]-1.17]
 }
 if(k==='garage')base[1]=garageDeck(base[0],base[2])
 if(k==='shade'&&a==='deliver'){base=from;tip=plan.point([2.82,.99,2.65]);aim=tip}
 return {base,tip,aim}
}
function carrier(p,height,width,offset){
 const shelf=group(p)
 box(shelf,'teal',0,height-.035,offset,width,.07,.46,.018)
 for(const x of [-width*.36,width*.36]){
  bar(shelf,'steel',[x,.40,-.21],[x,height-.067,offset],.035)
  bar(shelf,'iron',[x,.32,-.22],[x,height-.065,offset-.14],.026)
 }
 return shelf
}
export function handledParts(p,e,signals,ports,plan){
 const k=e.w.family
 if(k==='forge'){
  const starts=signals.map(o=>o.position.toArray())
  return (t,pose)=>{
   const completed=e.history.filter(h=>['left','right'].includes(h.a)&&h.after.events.at(-1)?.ok&&h.before.t<=t)
   const release=e.history.find(h=>h.a==='deliver'),f=release?clamp((t-release.before.t)/(release.after.t-release.before.t)):0
   for(let i=0;i<signals.length;i++){
    const h=completed.find(h=>h.a===(i?'right':'left'))
    if(!h){signals[i].position.fromArray(starts[i]);continue}
    const u=clamp((t-h.before.t)/(h.after.t-h.before.t))
    const carry=[pose.base[0]+.08,.93+i*.34,pose.base[2]-.43]
    const die=[-2.93,.95+i*.29,.86]
    const pos=lerp(lerp(starts[i],carry,(u-.72)/.28),die,(f-.69)/.31)
    signals[i].scale.setScalar(1);signals[i].position.fromArray(pos)
   }
  }
 }
 if(k==='pinball'||k==='coaster'){
  const delivery=e.history.find(h=>h.a==='deliver')
  return(t,pose)=>{
   if(!delivery||t<delivery.before.t)return
   const port=ports[delivery.before.events.at(-1)?.lane??0]
   const u=clamp((t-delivery.before.t)/(delivery.after.t-delivery.before.t))
   const tray=lerp(port,pose.tip,clamp(u/.18))
   signals[0].position.fromArray([tray[0],tray[1],tray[2]])
  }
 }
 if(k==='power'){
  const shelf=carrier(p,.35,1.11,-.53)
  const cargo=ports.map((port,i)=>{
   const g=group(p)
   box(g,'wood',0,.22,0,.52,.42,.48,.03)
   for(const dx of [-.18,.18])box(g,'teal',dx,.22,0,.046,.44,.49,.009)
   const lift=group(p,port[0],.40,-.90)
   box(lift,'steel',0,.024,0,1.06,.048,.74,.013)
   for(const d of [-1,1])box(lift,'teal',d*.49,.10,0,.065,.15,.74)
   return {g,lift}
  })
  return(t,pose)=>cargo.forEach(({g,lift},i)=>{
   shelf.position.fromArray(pose.base)
   const h=e.history.find(h=>h.a===(i?'right':'left')),prep=e.history.find(h=>h.a==='prepare')
   const fraction=h=>h?clamp((t-h.before.t)/(h.after.t-h.before.t)):0
   const start=plan.point([2.83+(i?.29:-.29),.78,2.96]),slot=[ports[i][0],.45,-.90]
   const cart=[pose.base[0]+(i?.28:-.28),.35,pose.base[2]-.53]
   const u=fraction(h),rise=h&&h.after.events.at(-1)?.ok?clamp(t-h.after.t)*.85:0
   lift.position.y=.40+rise;slot[1]+=rise
   const pos=lerp(lerp(start,cart,(fraction(prep)-.55)/.45),slot,(u-.55)/.45)
   pos[1]+=.30*Math.sin(Math.PI*clamp((u-.55)/.45));g.position.fromArray(pos)
  })
 }
 if(k==='feeder'||k==='fluid'){
  const fluid=k==='fluid',shelf=carrier(p,.73,.83,-.39)
  const cups=ports.map((port,i)=>{
   const g=group(p),r=fluid?.17:(i?.22:.20),height=fluid?.22:(i?.17:.12)
   cyl(g,fluid?'glass':'porcelain',0,.025,0,r*.80,.045)
   for(let n=0;n<20;n++){
    const a=n*Math.PI/10
    const wall=box(g,fluid?'glass':'porcelain',r*Math.sin(a),height*.56,r*Math.cos(a),r*.34,height,.025,.006)
    wall.rotation.y=a
   }
   ring(g,'steel',0,height,0,r,.013).rotation.x=Math.PI/2
   const fill=group(g)
   if(fluid)cyl(fill,'water',0,.077,0,r*.87,.088)
   else for(let n=0;n<11;n++){const a=n*2.4,b=r*.65*Math.sqrt(n/11);oval(fill,'oak',b*Math.cos(a),.062,b*Math.sin(a),.034,.032,.038)}
   return {g,fill}
  })
  return(t,pose)=>cups.forEach(({g,fill},i)=>{
   shelf.position.fromArray(pose.base)
   const h=e.history.find(h=>h.a===(i?'right':'left')),start=plan.point([2.85+(i?.29:-.29),fluid?.79:.12,2.96])
   const port=ports[i],end=[port[0],fluid?.805:.055,port[2]]
   const u=h?clamp((t-h.before.t)/(h.after.t-h.before.t)):0
   const hand=[pose.base[0]+(i?.18:-.18),.73,pose.base[2]-.39]
   const prep=e.history.find(h=>h.a==='prepare'),grab=prep?clamp((t-prep.before.t)/(prep.after.t-prep.before.t)):0
   g.position.fromArray(lerp(lerp(start,hand,(grab-.65)/.35),end,(u-.58)/.42))
   fill.visible=pose.state.events.some(v=>v.ok&&v.lane===i)
   const delivery=e.history.find(h=>h.a==='deliver')
   if(fill.visible&&delivery&&t>=delivery.before.t){
    const u=clamp((t-delivery.before.t)/(delivery.after.t-delivery.before.t))
    const carry=[pose.tip[0]+(i?.19:-.19),pose.tip[1],pose.tip[2]]
    g.position.fromArray(lerp(end,carry,u/.30))
   }
  })
 }
 if(k==='orchard'||k==='laundry'){
  const shelf=k==='laundry'?carrier(p,.46,.76,-.48):null
  const basket=group(p),station=plan.point([2.85,.05,2.95])
  box(basket,'oak',0,.031,0,.59,.062,.43,.018)
  for(const d of [-1,1]){
   for(const y of [.09,.18]){box(basket,'wood',0,y,d*.21,.59,.074,.035);box(basket,'wood',d*.28,y,0,.036,.073,.42)}
   bar(basket,'teal',[d*.28,.18,0],[d*.28,.38,0],.021)
  }
  bar(basket,'wood',[-.28,.38,0],[.28,.38,0],.029)
  const contents=signals.map((_,i)=>{
   const g=group(basket,i?.13:-.13,.06,0)
   if(k==='orchard')for(const dz of [-.095,.085])oval(g,'orange',0,.095,dz,.096,.097,.089)
   else for(let j=0;j<3;j++)box(g,i?'linen':'lake',0,.035+j*.045,0,.24,.048,.30,.022)
   return g
  })
  return(t,pose)=>{
   const prep=e.history.find(h=>h.a==='prepare'),delivery=e.history.find(h=>h.a==='deliver')
   const progress=h=>h?clamp((t-h.before.t)/(h.after.t-h.before.t)):0
   if(shelf)shelf.position.fromArray(pose.base)
   const carried=[pose.base[0]+.12,.46,pose.base[2]-.48]
   basket.position.fromArray(lerp(lerp(station,carried,(progress(prep)-.72)/.28),station,(progress(delivery)-.65)/.35))
   contents.forEach((g,i)=>g.visible=pose.state.events.some(h=>h.lane===i&&h.ok))
  }
 }
 if(k==='arms'){
  const coupling=group(p);cyl(coupling,'steel',0,.04,0,.095,.13);ring(coupling,'orange',0,.11,0,.09,.020).rotation.x=Math.PI/2
  return(t,pose)=>{
   const h=e.history.find(h=>['left','right'].includes(h.a)),i=h?.a==='right'?1:0
   const port=ports[i],dest=[port[0],1.04,-.47],start=plan.point([2.82,.87,2.88])
   const prep=e.history.find(h=>h.a==='prepare'),grab=prep?clamp(t-prep.after.t+.38,0,.38)/.38:0
   const held=[pose.base[0]+.24,.94,pose.base[2]-.33]
   const u=h?clamp((t-h.before.t)/(h.after.t-h.before.t)):0
   coupling.position.fromArray(lerp(lerp(start,held,grab),dest,(u-.62)/.38))
  }
 }
 return null
}
