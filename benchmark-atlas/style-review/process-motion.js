import {clamp,mix,phase,apparatusState} from '../batches/completion/tasks'
import {group,box,cyl,bar,oval,ring} from '../assets/kit'
const lerp=(a,b,f)=>a.map((x,i)=>mix(x,b[i],clamp(f)))
// Ground clearances are measured from the apparatus front edge, in world metres.
const aisle={press:.68,forge:.47,arms:.60,gear:.61,orchard:.56,pinball:.69,feeder:.73,power:.80,pendulum:.44,coaster:.69,fluid:.57,queue:1.08}
export function garageDeck(x,z){
 if(Math.abs(Math.abs(x)-1.52)>.68||z>-.17)return 0
 if(z>-.65)return .145*clamp((-.17-z)/.48)
 return .145+.58*clamp((-.65-z)/2.27)
}
function powerTransfer(base,lane,portX,f,rise=0){
 const start=[base[0]+(lane?.28:-.28),.365,base[2]-.53]
 return lerp(start,[portX,.45+rise,-.90],(f-.77)/.23)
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
  const counter=plan.point([2.85,k==='fluid'?.78:k==='feeder'?.12:.92,2.96])
  tip=lerp(lerp(oldtip,[base[0]+.13,.86,base[2]-.35],f/.20),counter,(f-.70)/.30)
  aim=lerp(port,tip,clamp(f/.25))
 }
 if(k==='power'&&a==='deliver'){
  tip=lerp(oldtip,[from[0]+.18,.75,from[2]-.26],f)
  aim=lerp(oldtip,[from[0],1.42,-.90],f)
 }
 if(k==='power'&&['left','right'].includes(a)){
  const pos=powerTransfer(base,Number(a==='right'),port[0],f)
  const grip=[pos[0],pos[1]+.28,pos[2]+.255]
  tip=lerp([base[0]+.14,.70,base[2]-.15],grip,clamp((f-.57)/.20));aim=lerp(aim,grip,clamp((f-.62)/.38))
 }
 if(k==='forge'&&a==='deliver'){
  const die=[-2.93,.90,.86]
  base=route([from,[from[0],0,1.83],[-2.93,0,1.83]],f)
  tip=lerp([base[0]+.19,1.03,base[2]-.39],die,(f-.68)/.32);aim=lerp(aim,die,f)
 }
 if(['spray','swing'].includes(k)&&['left','right','finish','deliver'].includes(a)){
  // Cross the moving stream or pendulum plane beside its fixed mast.
  const side=port[0]+(port[0]<0?.74:-.74)
  const west=[-.78,0,-.91],east=[.78,0,-.91],rest=[0,0,-.91]
  if(a==='deliver')base=lerp(from,[from[0],0,-2.16],f)
  else if(a==='finish')base=route([from,east,[.78,0,-1.33]],f)
  else{
   const front=[-.78,0,1.54]
   const entry=route([from,front,west],clamp(f*(a==='right'?2:3)))
   const u=clamp((f-(a==='right'?.5:1/3))/(a==='right'?.5:2/3))
   base=a==='right'?lerp(entry,rest,u):w.l2?route([entry,rest,east,[.78,0,-1.33]],u):lerp(entry,[side,0,-1.33],u)
  }
  tip=[base[0],.62,base[2]-.48];aim=[base[0],.57,base[2]-.92]
 }
 if(k==='smoke'&&a==='deliver'){
  base=lerp(from,[from[0],0,-3.67],f)
  tip=[base[0]+.24,.60,base[2]-.28]
  aim=[base[0],.92,-4.81]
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
 if(k==='press'){
  const tray=group(p)
  box(tray,'steel',0,0,0,.69,.048,.41,.01)
  box(tray,'orange',0,.085,0,.46,.124,.26,.015)
  const home=plan.point([2.89,1.115,2.96])
  return (t,pose)=>{
   let pos=home
   for(const h of e.history){
    const a=h.a
    if(t<=h.before.t)break
    const u=clamp((t-h.before.t)/(h.after.t-h.before.t))
    if(a==='prepare')pos=lerp(home,[-2.67,.866,-.75],(u-.58)/.42)
    if(a==='left'||a==='right'||a==='finish'){
     const end=a==='right'?0:e.w.l2?2.67:-.42
     const start=a==='finish'?0:-2.67
     pos=[start+(end-start)*u,.866,-.75]
     pose.tip=[pos[0],.96,-.52];pose.aim=pos
    }
    if(a==='deliver'){
     pos=lerp(pos,[pose.base[0],.86,pose.base[2]-.43],u)
     pose.tip=[pos[0],.95,pos[2]+.19];pose.aim=pos
    }
   }
   tray.position.fromArray(pos)
  }
 }
 if(k==='forge'){
  const starts=signals.map(o=>o.position.toArray())
  const tongs=[-.32,.29].map((dx,i)=>{
   const g=group(p)
   for(const d of [-1,1]){
    bar(g,i?'teal':'steel',[d*.052,0,.22],[d*.046,0,-.10],i?.048:.027)
    bar(g,'iron',[d*.046,0,-.10],[d*.155,-.12,-.24],.029)
    bar(g,'iron',[d*.155,-.12,-.24],[d*.134,-.21,-.26],.028)
   }
   cyl(g,'brass',0,0,-.07,.064,.065)
   return {g,rest:plan.point([2.90+dx,.97,2.95])}
  })
  return (t,pose)=>{
   const selected=e.history.find(h=>h.a==='bare'||h.a==='insulated'||(!e.w.l2&&h.a==='prepare'))
   for(const [i,{g,rest}] of tongs.entries()){
    const picked=selected&&t>=selected.after.t&&i===Number(selected.a==='insulated')
    g.position.fromArray(picked?pose.tip:rest);g.rotation.y=picked?0:plan.yaw
    g.rotation.x=picked?0:.34
   }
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
   if(!delivery||t<e.w.times[0]||t<delivery.before.t)return
   const port=ports[delivery.before.events.at(-1)?.lane??0]
   const tray=lerp(port,pose.tip,clamp((t-e.w.times[0])/.24))
   signals[0].position.fromArray([tray[0],tray[1],tray[2]])
  }
 }
 if(k==='power'){
  const shelf=carrier(p,.35,1.11,-.53)
  const cargo=ports.map((port,i)=>{
   const g=group(p)
   g.name='lift-cargo-'+i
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
   const cart=[pose.base[0]+(i?.28:-.28),.365,pose.base[2]-.53]
   const u=fraction(h),rise=h&&h.after.events.at(-1)?.ok?clamp(t-h.after.t)*.85:0
   lift.position.y=.40+rise;slot[1]+=rise
   const pos=u>.77?powerTransfer(pose.base,i,slot[0],u,rise):lerp(start,cart,(fraction(prep)-.55)/.45)
   g.position.fromArray(pos)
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
   if(fluid){
    cyl(fill,i?'lake':'orange',0,.088,0,r*.87,.174)
    for(const y of [.082,.125,.168])ring(g,'steel',0,y,0,r+.005,.005).rotation.x=Math.PI/2
   }
   else for(let n=0;n<11;n++){const a=n*2.4,b=r*.65*Math.sqrt(n/11);oval(fill,i?'clay':'oak',b*Math.cos(a),.062,b*Math.sin(a),.034,.032,.038)}
   return {g,fill}
  })
  return(t,pose)=>cups.forEach(({g,fill},i)=>{
   shelf.position.fromArray(pose.base)
   const h=e.history.find(h=>h.a===(i?'right':'left')),start=plan.point([2.85+(i?.29:-.29),fluid?.79:.12,2.96])
   const port=ports[i],end=[port[0],fluid?.805:.055,port[2]]
   const u=h?clamp((t-h.before.t)/(h.after.t-h.before.t)):0
   const spacing=fluid?.18:.24
   const hand=[pose.base[0]+(i?spacing:-spacing),.73,pose.base[2]-.39]
   const prep=e.history.find(h=>h.a==='prepare'),grab=prep?clamp((t-prep.before.t)/(prep.after.t-prep.before.t)):0
   g.position.fromArray(lerp(lerp(start,hand,(grab-.65)/.35),end,(u-.58)/.42))
   const accepted=pose.state.events.some(v=>v.ok&&v.lane===i)
   fill.visible=accepted||fluid&&u>.72&&u<1
   if(fluid&&h){
    // The dispensing valve meters one second, using the runner's four trapezoids.
    const flow=j=>apparatusState(e.w,i,h.after.t-1+j/4).flow
    let volume=0
    for(let j=0;j<4;j++)volume+=(flow(j)+flow(j+1))/8
    fill.scale.y=volume*clamp((u-.72)/.28)
    fill.position.y=.036
   }
   const delivery=e.history.find(h=>h.a==='deliver')
   if(fill.visible&&delivery&&t>=delivery.before.t){
    const u=clamp((t-delivery.before.t)/(delivery.after.t-delivery.before.t))
    const carry=[pose.tip[0]+(i?1:-1)*(fluid?.19:spacing),pose.tip[1],pose.tip[2]]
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
   const arm=signals[i],theta=(i?Math.PI:0)+.97*Math.sin(3.2*(phase(e.w,i,t)-1))
   const caught=pose.state.events.some(h=>h.ok&&h.lane===i)
   const jaw=[arm.position.x+1.02*Math.cos(theta),1.116,arm.position.z-1.02*Math.sin(theta)]
   coupling.position.fromArray(caught?jaw:lerp(lerp(start,held,grab),jaw,(u-.62)/.38))
   if(caught)pose.aim=jaw
  }
 }
 return null
}
