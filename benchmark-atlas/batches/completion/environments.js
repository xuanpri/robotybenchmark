import {doubleLock} from './lock-transfer'
import {siding} from './rail-route'
import {smokePuffs} from '../../panorama-review/revisions'
import {enabled} from '../../style-review/range'
import {gelato} from './ice'
import {pot,pipe} from '../../assets/kit'
import {group,box,cyl,bar,oval,ring,crate,sides,laneX,footing,counter,basin,rim,vessel,rack,rail,screen,chute,gear,wheel,glazed,crateStand,awning,tree,walkway} from './fittings'
import {phase,clamp,mix,terminalLane,transit,liftHeight} from './tasks'
const {sin,cos,PI}=Math
const tint=i=>i?'lake':'orange'
const workZ=-.9
// Register only moving process meshes for optical probes. Fixed housings are never targets.
export function apparatus(p,w,prep){
 const updates=[],signals=[],ports=[]
 function target(i,x,y,z,build){
  const g=group(p,x,y,z);const update=build(g);signals.push(g)
  updates.push((t,s)=>update(phase(w,i,t,s.events),t,s));return g
 }
 const portsAt=(x,y,z)=>ports.push([x,y,z])
 const dual=w.l2||['coffee','lift','lock','arms','gear','rail','shade','smoke','garage','pendulum','queue','collapse','power'].includes(w.family)
 const lanes=dual?[0,1]:[0]
 const each=fn=>lanes.forEach(i=>fn(i,laneX(i),workZ))
 function cabinet(x,z,width,h,parent=p){counter(parent,x,z,width,.88,h);box(parent,'teal',x,h*.5,z,width-.16,h-.22,.73,.045)
 for(const s of sides){box(parent,'wood',x+s*width*.23,h*.53,z+.38,width*.43,h*.68,.046,.016);bar(parent,'brass',[x+s*width*.13,h*.62,z+.42],[x+s*width*.13,h*.71,z+.42],.026)}}
 switch(w.family){
 case 'milk':{
  cabinet(-.45,-.96,5.2,.88);glazed(p,-.45,-2.21,5.3,1.72);rack(prep,2.8,2.97,1.45,1.24)
  for(const dx of [-.4,.4])vessel(prep,2.8+dx,1.29,2.97,.13,.23)
  each((i,x,z)=>{rim(p,'iron',x,1,z,.64,.07);cyl(p,'steel',x,1.23,z,.58,.42);rim(p,'steel',x,1.47,z,.59)
   for(const s of sides)bar(p,'iron',[x+s*.52,1.29,z],[x+s*.78,1.34,z],.06)
   target(i,x,1.43,z,g=>{const bubbles=Array.from({length:9},(_,j)=>oval(g,'milk',.34*cos(j*.8),0,.34*sin(j*.8),.23,.11,.23));return q=>{g.position.y=1.41+.31*q;bubbles.forEach((b,j)=>b.scale.y=.09+.075*q+.03*sin(8*q+j))}})
   portsAt(x,.73,-.34)})
  break}
 case 'coffee':{
  counter(p,0,-.65,4.6,2.3,.79);cyl(p,'iron',0,.93,-.65,1.60,.20);rim(p,'brass',0,1.1,-.65,1.48)
  for(const s of sides){footing(p,s*1.85,-1.7,2.02);bar(p,'steel',[s*1.85,2,-1.7],[s*1.25,2,-.65],.09);cyl(p,'brass',s*1.25,1.83,-.65,.12,.31)}
  cabinet(2.9,2.94,1.5,.76,prep)
  for(const i of w.l2?[0,1]:[0]){
   const jet=cyl(p,'#563423',i?-1.25:1.25,1.52,-.65,.024,.43)
   updates.push(t=>{const pulse=Math.cos((phase(w,i,t)-1)*3+(i?.52:0));jet.scale.y=.18+clamp((pulse+.15)/1.15);jet.position.y=1.68-.20*jet.scale.y})
  }
  each((i)=>{target(i,0,1.05,-.65,g=>{const holder=group(g);cyl(holder,tint(i),0,.06,0,.29,.12);rim(holder,'steel',0,.15,0,.23)
    return q=>{const a=(q-1)*2.6+i*PI;holder.position.set(1.25*cos(a),0,1.25*sin(a))}})
   portsAt(i?-1.25:1.25,1.16,-.65)})
  break}
 case 'ice':{
  cabinet(-1.55,-1.03,3.1,.80);cabinet(1.43,-.9,2.48,.71);glazed(p,-1.55,-1.65,3.1,1.59)
  counter(prep,2.85,2.98,1.57,.93,.81,'steel')
  box(prep,'teal',2.86,1.27,3.42,1.61,.88,.13)
  for(const side of [-1,1])box(prep,'teal',2.85+side*.74,1.25,3.18,.09,.84,.52)
  box(prep,'oak',2.85,2.40,3.43,1.58,.10,.22)
  for(const side of [-1,1])box(prep,'teal',2.85+side*.74,2.03,3.43,.09,.76,.12)
  for(const side of [-1,1])box(prep,'lake',2.85+side*.60,.91,2.85,.08,.10,.77)
  each((i,x,z)=>{const y=i?.82:.92;box(p,'steel',x,y,z,1.07,.08,.73,.05)
   target(i,x,y+.05,z,g=>{const deform=gelato(g,i);return(q,t,s)=>deform(s.chilled===i?.87*q:q)});portsAt(x,y+.22,z+.32)})
  break}
 case 'lift':{
  for(const x of [-1.52,1.52]){
   for(const side of sides){
    footing(p,x+side*1.14,-1.78,4.20)
    bar(p,'steel',[x+side*1.08,.12,-1.66],[x+side*1.08,4.10,-1.66],.052)
   }
   box(p,'marine',x,4.14,-1.44,2.43,.23,.87)
   box(p,'steel',x,.046,.11,2.14,.092,.34)}
  walkway(p,0,1.25,5.6,.8);screen(p,0,.24,.97,2.06,'concrete');cabinet(2.93,2.98,.83,1.,prep)
  each((i,x,z)=>{
   // A sliding brass indicator repeats the car motion at the jamb, including
   // slow departures where the cab itself is above the operator's eye line.
   box(p,'marine',x+(i?-.82:.82),1.27,.084,.24,1.52,.08)
   for(let j=0;j<3;j++)box(p,'porcelain',x+(i?-.82:.82),.64+.56*j,.134,.20,.042,.025)
   target(i,x,0,-1.03,g=>{
    const pointer=box(g,'orange',i?-.82:.82,.64,1.20,.235,.108,.058,.017)
    box(g,'steel',0,.055,0,2.04,.11,1.99,.02)
    box(g,'teal',0,1.13,-.95,2.04,2.2,.10)
    for(const side of sides){box(g,'teal',side*.97,1.14,0,.10,2.21,1.94)
     bar(g,'oak',[side*.90,.90,-.76],[side*.90,.90,.70],.039)}
    box(g,'porcelain',0,2.24,-.67,2.05,.12,.64)
    box(g,'teal',0,2.22,.91,2.05,.14,.12)
    const doors=sides.map(side=>box(g,'lake',side*.465,1.15,.923,.92,2.03,.065,.014))
    return(q,t,state)=>{
     const called=state.events.some(e=>e.lane===i&&e.ok)
     g.position.y=called&&t>=w.times[i]?liftHeight(1):liftHeight(q)
     pointer.position.y=.64+(called&&t>=w.times[i]?0:1.12*Math.abs(1-q))-g.position.y
     const open=called?clamp((t-w.times[i]+.5)*2):0
     doors.forEach((door,j)=>{const side=sides[j];door.scale.x=1-.90*open;door.position.x=side*(.465+.414*open)})
    }})
   portsAt(x,.90,.14)})
  break}
 case 'rail':{
  for(const z of [-1.53,-.53])bar(p,'steel',[-3.9,.13,z],[3.9,.13,z],.049)
  for(let j=0;j<16;j++)box(p,'wood',-3.8+j*.50,.07,-1.03,.20,.12,1.46)
  walkway(p,-1.52,.58,1.03,2.43);if(w.l2)siding(p);else walkway(prep,2.7,.3,.98,3.61);awning(prep,2.94,2.99,1.5,1.76,'teal')
  target(0,-2.7,.27,-1.04,g=>{box(g,'teal',0,.45,0,1.43,.70,.71,.08);box(g,'steel',.39,.91,0,.55,.35,.65,.04);for(const d of sides)for(const side of sides)cyl(g,'rubber',d*.48,.08,side*.34,.18,.09).rotation.x=PI/2;return q=>g.position.x=Math.min(w.l2?2.86:Infinity,-3.18+4.25*q)})
  footing(p,-2.03,.24,1.1);target(1,-2.03,1.07,.24,g=>{box(g,'milk',.71,0,0,1.5,.12,.12);for(const dx of [.28,.68,1.1])box(g,'orange',dx,0,.001,.19,.13,.13);return (_,t)=>g.rotation.z=1.47*clamp((.88-Math.abs(sin(2.2*(phase(w,0,t)-1))))/.41)})
  portsAt(-1.38,.52,-2.05);portsAt(2.68,.52,-2.05);break}
 case 'lock':{
  if(w.l2){doubleLock(p,prep,w,ports,signals,updates);break}
  each((i,x,z)=>{
   for(const side of sides){
    box(p,'concrete',x+side*1.12,.34,z,.21,.80,3.46)
    box(p,'wood',x+side*.99,.45,z,.08,.15,3.31)}
   for(const end of sides)for(const side of sides){
    const pivot=group(p,x+side*1.04,.21,z+end*1.60)
    cyl(p,'iron',x+side*1.04,.60,z+end*1.60,.09,1.12)
    box(pivot,'teal',-side*.55,.37,0,1.12,.76,.12,.025)
    for(const y of [.12,.62])bar(pivot,'steel',[-side*.09,y,.08],[-side*1.03,y,.08],.028)
    bar(pivot,'brass',[-side*.08,.12,.084],[-side*1.02,.61,.084],.027)
    updates.push((t,s)=>{const pass=s.events.find(e=>e.ok&&e.lane===i)
     pivot.rotation.y=side*end*(.27+(end<0&&pass?1.17*clamp((t-pass.end)*2):0))})
   }
   target(i,x,.44,z,g=>{
    box(g,'water',0,0,0,2.04,.12,3.11)
    const boat=group(g,0,.06,.55)
    oval(boat,'marine',0,.09,0,.36,.16,.72)
    box(boat,'oak',0,.20,0,.64,.105,1.10,.055)
    box(boat,'porcelain',0,.39,.31,.48,.32,.35,.045)
    box(boat,'lake',0,.43,.116,.38,.14,.04)
    box(boat,'teal',0,.58,.31,.55,.07,.42,.025)
    crate(boat,0,.255,-.21,.37)
    for(const side of sides){cyl(boat,'iron',side*.25,.29,-.44,.035,.10)}
    return(q,t,s)=>{g.position.y=.29+.41*clamp(q)
     const pass=s.events.find(e=>e.ok&&e.lane===i)
     boat.position.z=pass?.end<=t?mix(.55,-2.62,clamp((t-pass.end-.35)/1.6)):.55}
   })
   for(let j=0;j<8;j++)box(p,'milk',x-1.01,.18+j*.10,z+.97,.08,.024,.24)
   portsAt(x,.76,z+.95)})
  rail(p,0,1.15,2.2);cabinet(2.9,2.97,1.05,.91,prep)
  const handle=group(prep,2.90,1.06,2.54);wheel(handle,0,0,0)
  box(handle,'porcelain',0,.19,.04,.066,.096,.045)
  updates.push((t,s)=>handle.rotation.z=s.events.filter(e=>e.ok).reduce((a,e)=>a+clamp((t-e.end)*2)*1.72,0))
  break}
 case 'press':{
  counter(p,0,-.94,5.52,1.22,.67);chute(p,[-3,.80,-.75],[3,.80,-.75],.65)
  each((i,x,z)=>{for(const d of sides){footing(p,x+d*.62,z-.27,2.34);cyl(p,'steel',x+d*.56,1.55,z,.067,1.45)}
   box(p,'teal',x,2.31,z,1.47,.31,.67,.047);target(i,x,1.62,z,g=>{cyl(g,'steel',0,.27,0,.15,.54);box(g,tint(i),0,0,0,.92,.26,.60,.03);return q=>g.position.y=1.25+.59*(.5+.5*cos(3*(q-1)))})
   portsAt(x,.87,z+.25)});rack(prep,2.89,2.96,1.38,1.04);break}
 case 'forge':{
  each((i,x,z)=>{cabinet(x,z,1.89,.78);box(p,'clay',x,1.06,z-.40,1.65,.65,.27,.04);for(const d of sides)box(p,'clay',x+d*.77,1.1,z,.17,.65,.92)
   target(i,x,.98,z,g=>{const ingot=box(g,'clay',0,0,0,.95,.28,.45,.055);ingot.material=ingot.material.clone();ingot.userData.localMaterial=true;return q=>ingot.material.color.setHSL(.06+.015*q,.92,clamp(.76-.46*q,.15,.8))});portsAt(x,1.02,z+.26)})
  counter(prep,2.90,2.95,1.46,.88,.82);break}
 case 'arms':{
  each((i,x,z)=>{cyl(p,'marine',x,.25,z,.60,.48);cyl(p,'brass',x,.53,z,.45,.12)
   target(i,x,.57,z,g=>{bar(g,'porcelain',[0,0,0],[.12,.94,0],.14);oval(g,'teal',.12,.94,0,.22,.22,.20);bar(g,'porcelain',[.12,.94,0],[.87,.70,.12],.105);for(const d of sides)bar(g,'iron',[.85,.72,.12+d*.10],[1.02,.62,.12+d*.12],.044)
    return q=>g.rotation.y=(i?PI:0)+.97*sin(3.2*(q-1))});portsAt(x+(i?-.76:.76),1.2,z+.16)})
  screen(p,0,-1.40,.93,1.50,'teal');counter(prep,2.85,2.91,1.27,.86,.75);break}
 case 'gear':{
  counter(p,0,-.99,5.08,1.68,.91)
  each((i,x,z)=>{cyl(p,'iron',x,1.04,z,.78,.15);target(i,x,1.24,z,g=>{const cog=gear(g,0,0,0,.76,i?18:12)
    for(const s of sides){
     cyl(g,'ink',0,.095,s*.60,.088,.034)
     rim(g,'porcelain',0,.119,s*.60,.093,.019)
    }
    return q=>g.rotation.y=(i?-1:1)*(q-1)*4.0});portsAt(x,1.19,z+.56)
   const small=gear(p,x+.83,1.21,z+.18,.30,8);updates.push(t=>small.rotation.y=(i?6:-3)*(phase(w,i,t)-1))})
  cabinet(2.87,2.97,1.33,.88,prep);for(const x of [2.64,3.1])cyl(prep,'steel',x,1.02,2.96,.072,.31);break}
 case 'orchard':{
  each((i,x,z)=>{box(p,'wood',x,.18,z,1.95,.33,1.65,.06);box(p,'clay',x,.37,z,1.82,.09,1.51);tree(p,x,z-.25,1.92)
   bar(p,'wood',[x-.52,.33,z+.34],[x-.24,1.61,z],.054)
   target(i,x,1.52,z+.33,g=>{const fruit=[-.38,0,.39].map((dx,j)=>{bar(g,'wood',[dx,.27,0],[dx,.06,.03],.024);const o=oval(g,'orange',dx,-j*.038,.04,.18,.21,.18);o.material=o.material.clone();o.userData.localMaterial=true;return o})
    return(q,t,s)=>{fruit.forEach(o=>o.material.color.setHSL(.34-.32*clamp(q),.8,.41));g.position.y=1.52-(q>1.15?.95*clamp((q-1.15)*4):0);const picked=s.events.some(e=>e.ok&&e.lane===i);for(const o of fruit)o.visible=!picked}});portsAt(x,1.48,z+.46)})
  awning(prep,2.88,3.05,1.77,1.98,'leaf');if(!enabled(w.site))vessel(prep,2.88,.06,3.0,.38,.36,'oak');break}
 case 'shade':{
  each((i,x,z)=>{basin(p,x,z,2.16,2.70,.37,'oak')
   for(const dx of [-.72,-.24,.24,.72])for(const dz of [-.73,0,.73])pot(p,x+dx,.33,z+dz,.43)
   for(const d of sides){footing(p,x+d*.99,z-1.04,2.55);bar(p,'steel',[x+d*.99,2.55,z-1.04],[x+d*.99,2.13,z+1.13],.042)}
   cyl(p,'teal',x,2.54,z-1.06,.14,2.14).rotation.z=PI/2
   target(i,x,1.01,z+.94,g=>{const dial=cyl(g,'porcelain',0,0,0,.25,.08);dial.rotation.x=PI/2;const needle=group(g,0,0,.07);bar(needle,'red',[0,0,0],[0,.20,0],.022);return q=>needle.rotation.z=1.45-2.4*q})
   const cloth=box(p,'linen',x,2.46,z-.79,1.98,.05,1);cloth.rotation.x=.19
   const exposure=box(p,'brass',x+.361,1.08,z+.94,.081,.42,.09)
   box(p,'marine',x+.36,1.04,z+.90,.123,.61,.072)
   updates.push((t,s)=>{const closed=s.events.find(e=>e.lane===i&&e.ok),u=closed?clamp((t-closed.end)*2):0
    cloth.scale.z=.38+1.69*u;cloth.position.z=z-.79+.837*u;cloth.position.y=2.46-.155*u
    exposure.scale.y=clamp(.84*phase(w,i,t,s.events));exposure.position.y=.83+.21*exposure.scale.y})
   portsAt(x,1.03,z+1.11)})
  counter(prep,2.85,2.99,1.22,.60,.85);wheel(prep,2.82,.99,2.65);break}
 case 'spray':case 'swing':{
  const water=w.family==='spray';walkway(p,0,-.28,6.5,.99,water?'concrete':'wood')
  each((i,x,z)=>{if(water){for(const d of sides)pot(p,x+d*.61,0,z-.69,.92)
    cyl(p,'steel',x,.80,z,.084,1.61);target(i,x,1.60,z,g=>{bar(g,'brass',[0,0,0],[.57,.05,0],.067)
     for(let j=0;j<5;j++)bar(g,'water',[.55,.03,0],[1.10+j*.14,-.82-j*.09,.11*j],.019)
     return q=>g.rotation.y=1.58*sin(2.2*(q-1))})
   }else{for(const d of sides)footing(p,x,z+d*.85,2.67);bar(p,'steel',[x,2.68,z-.96],[x,2.68,z+.96],.10)
    target(i,x,2.63,z,g=>{bar(g,'brass',[0,0,0],[0,-1.54,0],.046);oval(g,tint(i),0,-1.63,0,.33,.37,.34);return q=>g.rotation.z=1.03*cos(2.2*(q-1))})}
   portsAt(x,.54,z+.49)})
  if(water){awning(p,.10,.67,1.10,1.53,'leaf');crateStand(prep,2.9,3.02)}else{rail(p,0,.80,1.0,.58);walkway(prep,2.84,2.96,1.63,.88);box(prep,'oak',2.85,.38,3.0,.83,.60,.47,.04)}
  break}
 case 'pinball':case 'coaster':{
  const car=w.family==='coaster'
  const points=car?[[-3,1.85,-1.14],[-1.3,1.10,-.80],[.28,.72,-1.33],[1.3,.61,-.76]]:[[-2.8,1.5,-1.64],[-1.4,1.28,-.44],[.20,1.08,-1.6],[1.18,.91,-.62]]
  for(let j=1;j<points.length;j++){chute(p,points[j-1],points[j],car?.50:.83);footing(p,points[j-1][0],points[j-1][2],points[j-1][1]-.04)}
  for(const i of [0,1]){const dest=[2.55,.55,-1.51+i*1.52];chute(p,points.at(-1),dest,.52);footing(p,dest[0],dest[2],.51);portsAt(...dest)}
  if(!car)for(const a of points.slice(1,-1)){const bump=box(p,'rubber',a[0],a[1]+.16,a[2]-.07,.71,.24,.095,.035);bump.rotation.y=.73}
  if(!car){
   const bed=box(p,'wood',-.81,1.12,-1.12,4.30,.13,1.82,.035);bed.rotation.z=-.146
   for(const d of sides){const cheek=box(p,'rubber',-.81,1.24,-1.12+d*.86,4.18,.17,.12,.025);cheek.rotation.z=-.146}
  }else{
   for(const dx of [-.4,.40]){footing(p,-1.1+dx,-1.46,1.62);bar(p,'steel',[-1.1+dx,1.60,-1.46],[-1.1+dx,1.60,-.55],.046)}
   box(p,'teal',-1.1,1.24,-1.51,1.10,.79,.09,.03);box(p,'teal',-1.1,1.64,-1.37,1.13,.10,.37,.02)
   const pointsBlade=box(p,'brass',1.24,.68,-.76,.54,.07,.10,.014)
   updates.push(t=>pointsBlade.rotation.y=.56*Math.cos(t*1.14))
  }
  target(0,0,0,0,g=>{if(car){box(g,'orange',0,.18,0,.43,.25,.32,.045);for(const dx of sides)for(const dz of sides)cyl(g,'iron',dx*.15,.07,dz*.15,.07,.07).rotation.x=PI/2}else oval(g,'orange',0,.17,0,.18,.18,.18)
   return(q,t)=>g.position.set(...transit(w,t).point)})
  counter(prep,2.84,2.99,1.48,.88,.69);basin(group(prep,2.84,.78,2.99),0,0,.70,.52,.19,'teal');break}
 case 'bath':{
  each((i,x,z)=>{box(p,'porcelain',x,.09,z,2.08,.18,1.63,.048)
   box(p,'porcelain',x,.38,z-.76,2.08,.76,.12,.034)
   for(const d of sides){box(p,'porcelain',x+d*.98,.38,z,.12,.76,1.62,.033);box(p,'porcelain',x+d*.84,.39,z+.76,.35,.77,.12,.027)}
   box(p,'glass',x,.43,z+.76,1.39,.58,.062);box(p,'steel',x,.77,z+.76,1.52,.055,.086)
   for(const d of sides)bar(p,'steel',[x+d*.93,.76,z-.67],[x+d*.93,.76,z+.68],.039)
   pipe(p,'steel',[[x-.65,.12,z-.93],[x-.65,1.12,z-.93],[x-.42,1.14,z-.67],[x-.42,1.04,z-.56]],.054)
   const stream=cyl(p,'lake',x-.42,.75,z-.56,.036,.54)
   updates.push((t,s)=>{const y=.30+.43*clamp(phase(w,i,t,s.events),0,1.2)
    stream.visible=!s.events.some(e=>e.lane===i&&e.ok)
    stream.scale.y=(1.04-y)/.54;stream.position.y=(1.04+y)/2})
   target(i,x,.36,z,g=>{box(g,'water',0,0,0,1.80,.08,1.34,.05);rim(g,'milk',-.42,.04,-.51,.14,.012);return q=>g.position.y=.30+.43*clamp(q,0,1.2)})
   portsAt(x,.83,z+.85)})
  screen(prep,2.85,3.25,1.73,1.29,'porcelain')
  for(const dx of [-.32,.32]){bar(prep,'steel',[2.85+dx,.18,3.14],[2.85+dx,1.03,3.14],.067);wheel(prep,2.85+dx,.83,3.01,.17)}
  break}
 case 'laundry':{
  each((i,x,z)=>{const dz=i?-.47:.20;for(const d of sides)footing(p,x+d*.95,z+dz,2.47)
   bar(p,'steel',[x-.97,2.39,z+dz],[x+.97,2.39,z+dz],.038)
   const cover=box(p,'teal',x,2.55,z+dz-.39,1.81,.075,1)
   updates.push((t,s)=>{cover.scale.z=s.covered===i?1.21:.12;cover.position.z=z+dz-.51+cover.scale.z*.5})
   target(i,x,2.28,z+dz,g=>{const fabric=box(g,i?'linen':'lake',0,-.48,0,1.07,.96,.045,.018);fabric.material=fabric.material.clone()
    for(const d of sides)box(g,'wood',d*.41,.035,0,.085,.12,.075)
    return(q,t,s)=>{fabric.material.color.setHSL(i?.10:.52,.32,.25+.40*clamp(q));fabric.rotation.z=.036*sin(t*1.8);const gathered=s.events.some(e=>e.lane===i&&e.ok);fabric.visible=!enabled(w.site)||!gathered;g.scale.y=gathered&&!enabled(w.site)?.16:1}})
   portsAt(x,1.78,z+dz+.19)})
  rail(p,0,-2.25,5.72);glazed(prep,2.8,3.38,1.83,1.85);if(!enabled(w.site))vessel(prep,2.73,.04,2.96,.41,.39,'oak')
  const cloud=group(p,-2.5,2.88,-1.85);for(let j=0;j<3;j++)oval(cloud,'linen',j*.42,.13*sin(j*2),0,.49,.22,.26);updates.push(t=>cloud.position.x=-2.5+t*.26)
  break}
 case 'feeder':{
  cabinet(0,-1.14,4.70,.67)
  each((i,x,z)=>{cyl(p,'glass',x,1.60,z,.43,.98);cyl(p,'wood',x,2.14,z,.47,.10);cyl(p,'oak',x,1.48,z,.36,.65)
   target(i,x,1.01,z+.27,g=>{const drum=gear(g,0,0,0,.34,9);drum.rotation.x=PI/2
    const teeth=Array.from({length:5},()=>oval(g,i?'clay':'oak',0,0,0,.049,.041,.052))
    box(drum,'porcelain',.24,.119,0,.106,.063,.107)
    return(q,t,s)=>{
     drum.rotation.y=3.1*q
     teeth.forEach((pellet,j)=>{
      const u=q*3.1-j*.106
      pellet.visible=u>=2.62&&u<=3.34
      const v=clamp((u-2.62)/.72);pellet.position.set(.045*sin(j*3),-.12-.74*v,.70*v)
     })
    }})
   chute(p,[x,.90,z+.20],[x,.38,z+.85],.29);portsAt(x,.26,z+.98)})
  if(!enabled(w.site))vessel(prep,2.90,.09,2.98,.34,.21,'porcelain')
  else{
   box(prep,'teal',2.85,.066,2.96,1.22,.068,.60,.022)
   box(prep,'porcelain',2.85,.109,2.96,1.19,.022,.57,.012)
   for(const [x,,z] of ports)cyl(p,'steel',x,.035,z,.25,.040)
  }
  walkway(prep,2.90,2.94,1.44,.85,'oak');break}
 case 'smoke':case 'garage':case 'collapse':{
  const k=w.family
  for(const i of [0,1]){
   const x=laneX(i),z=-.85;walkway(p,x,z,1.50,3.78,k==='garage'?'iron':'concrete')
   if(k==='garage'){
    if(enabled(w.site)){
     chute(p,[x,-.045,-.17],[x,.10,-.65],1.34)
     box(p,'iron',x,.64,-3.22,1.34,.17,.60,.014)
    }
    chute(p,[x,.10,z+.2],[x,.68,z-2.07],1.34);for(const d of sides)for(const u of [-1.51,.71])footing(p,x+d*.79,z+u,1.82)}
   else{for(const d of sides){box(p,k==='smoke'?'concrete':'oak',x+d*.76,.36,z,.11,.72,3.28);footing(p,x+d*.74,z-1.52,1.69)}box(p,'teal',x,1.70,z-1.52,1.6,.15,.19)}
   target(i,x,0,z,g=>{
    if(k==='smoke'&&enabled(w.site)){
     for(let j=0;j<3;j++){const cloud=group(g,.09*sin(j*2),.08,-.74+j*.39);smokePuffs(cloud);cloud.scale.set(.91,.73,.91);cloud.rotation.y=.45+j*.91}
     return q=>{g.position.z=z+1.04*sin(2.2*(q-1));g.position.y=.05+.08*sin(5*q)}
    }
    if(k==='smoke'){const fog=Array.from({length:5},(_,j)=>oval(g,'linen',.24*sin(j*2),.51+.15*cos(j),-.96+j*.28,.40,.31,.37));return q=>{g.position.z=z+1.04*sin(2.2*(q-1));fog.forEach((m,j)=>m.position.y=.52+.09*sin(5*q+j))}}
    if(k==='garage'){box(g,'water',0,.16,0,1.29,.08,1.12,.035);return q=>{g.scale.z=.30+1.37*q;g.position.y=.10+.17*q}}
    const arches=Array.from({length:6},(_,j)=>{const hinge=group(g,-.55,.12,1.04-j*.48);box(hinge,j%2?'oak':'clay',0,.59,0,.22,1.18,.30,.027);return hinge})
    return q=>arches.forEach((o,j)=>{
     if(!enabled(w.site)){o.rotation.z=-1.43*clamp(7*q-j);return}
     // During the precursor the leaves lean along the kerb. They can only
     // swing across the traffic envelope once this lane reaches closure.
     const limit=w.l2?.83:1.18,fall=clamp(8*(q-limit)-j*.24)
     o.rotation.x=-.74*clamp(6*q-j*.58+.28)*(1-fall)
     o.rotation.z=-1.43*fall
    })
   });portsAt(x,.48,z-1.63)
  }
  if(k==='smoke'){
   const vane=group(p,0,2.38,-1.05)
   cyl(p,'steel',0,2.14,-1.05,.04,.49)
   bar(vane,'steel',[-.45,0,0],[.45,0,0],.035)
   box(vane,'orange',-.31,0,0,.28,.26,.05)
   updates.push(t=>vane.rotation.y=1.25*sin(2.2*(phase(w,0,t)-1)))
   cabinet(0,-1.06,.96,1.80);const fan=gear(p,0,1.88,-1.05,.44,7);updates.push(t=>fan.rotation.y=t*1.6);screen(prep,2.8,3.12,1.34,1.36,'concrete')}
  else if(k==='garage'){walkway(prep,2.90,2.99,1.42,.97);footing(prep,2.98,3.12,1.11);box(prep,'brass',2.98,1.07,3.04,.32,.18,.11,.025)}
  else{rack(prep,2.88,2.99,1.29,1.05);crate(prep,2.84,.23,2.99,.44)}
  break}
 case 'power':{
  each((i,x,z)=>{for(const d of sides)footing(p,x+d*.64,z-.18,2.51)
   box(p,'teal',x,2.46,z-.17,1.46,.19,.54);box(p,'steel',x,.33,z,1.16,.13,1.01);if(!enabled(w.site))crate(p,x,.41,z,.51)
   const meterX=enabled(w.site)?x+(i?-1.0:1.0):x
   box(p,'marine',meterX,.98,z+.61,.82,.73,.16,.035).name='lift-meter-'+i
   if(enabled(w.site)){
    box(p,'teal',meterX,.34,z+.61,.15,.68,.15)
    box(p,'iron',meterX,.035,z+.61,.34,.07,.33)
    for(let j=0;j<8;j++){
     const f=j/7
     cyl(p,'steel',x,.31+.065*f,.32-.86*f,.052,1.06).rotation.z=PI/2
    }
    for(const d of [-1,1])bar(p,'teal',[x+d*.49,.24,.32],[x+d*.49,.31,-.54],.041)
    for(const d of [-1,1])box(p,'iron',x+d*.45,.115,.27,.078,.23,.087)
   }
   for(let j=0;j<7;j++){const a=-.97+j*.277
    box(p,j<5?'steel':'orange',meterX-.24*sin(a),.94+.24*cos(a),z+.747,.024,.055,.012).rotation.z=a}
   target(i,meterX,1.04,z+.72,g=>{box(g,'porcelain',0,0,0,.65,.38,.04);const needle=group(g,0,-.10,.05);bar(needle,'orange',[0,0,0],[0,.24,0],.028);return q=>needle.rotation.z=-.97+1.56*q})
   portsAt(x,.70,z+.21)})
  if(enabled(w.site))counter(prep,2.83,2.96,1.28,.81,.70);else crateStand(prep,2.89,2.99);break}
 case 'pendulum':{
  for(const d of sides)footing(p,d*2.31,-1.07,2.69);box(p,'teal',0,2.70,-1.07,4.84,.18,.24)
  for(const i of [0,1]){const x=i?.72:-.72
   target(i,x,2.59,-.98,g=>{bar(g,'steel',[0,0,0],[0,-1.40,0],.027);oval(g,tint(i),0,-1.50,0,.22,.22,.22)
    return(q,t)=>g.rotation.z=(i?-1:1)*(.22+.43*cos((w.l2&&i?2.8:2.1)*(q-1)))})
   portsAt(x,.83,-.42)}
  counter(p,0,-.36,3.73,.46,.69);bar(p,'brass',[-1.79,.81,-.37],[1.79,.81,-.37],.038);counter(prep,2.83,2.95,1.30,.69,.81)
  cyl(prep,'steel',2.87,1.04,2.95,.13,.38);break}
 case 'fluid':{
  cabinet(0,-1.13,4.85,.74);cyl(p,'glass',0,1.85,-1.56,.44,1.48);cyl(p,'water',0,1.79,-1.56,.38,.98)
  const valve=gear(p,0,1.13,-.92,.34,8);updates.push(t=>valve.rotation.y=phase(w,0,t)*2.5)
  each((i,x,z)=>{pipe(p,'glass',[[0,1.23,-1.45],[x*.60,1.25,z-.35],[x,1.17,z],[x,1.08,z+.40]],.10)
   target(i,x,1.06,z+.42,g=>{const stream=cyl(g,tint(i),0,-.13,0,.076,.29);const cup=cyl(g,'water',0,-.23,0,.19,.11)
    let indicator=null
    if(enabled(w.site)){
     cyl(p,'glass',x,1.24,z+.32,.129,.33)
     for(const y of [1.08,1.4])rim(p,'steel',x,y,z+.32,.13,.018)
     indicator=cyl(g,'lake',0,.14,-.10,.099,.13)
    }
    return q=>{if(indicator)indicator.position.y=.115+.128*clamp(q)
     const flow=Math.max(0,1-Math.abs(q-1)*3.2);stream.scale.y=.08+1.15*flow;stream.position.y=-.15*stream.scale.y;cup.visible=!enabled(w.site);cup.scale.y=.20+.93*clamp(q)}})
   portsAt(x,.85,z+.42)})
  counter(prep,2.85,2.95,1.58,.81,.71);if(!enabled(w.site))for(const d of sides)vessel(prep,2.85+d*.32,.80,2.96,.18,.31,'glass');break}
 case 'queue':{
  each((i,x,z)=>{const height=.81+i*.36;counter(p,x,z,1.64,2.43,height-.15,'steel')
   for(let j=0;j<12;j++){const roll=cyl(p,'steel',x,height,z-1.10+j*.19,.073,1.27);roll.rotation.z=PI/2}
   for(const d of sides){box(p,'teal',x+d*.67,height+.12,z,.09,.26,2.54);footing(p,x+d*.74,z-1.04,height+.20)}
   chute(p,[x,height,z+1.08],[0,.69,.95],.69)
   target(i,x,height+.09,z,g=>{
    const arm=group(g,0,.46,1.05)
    box(arm,'brass',0,0,0,1.24,.072,.079)
    box(arm,'lake',.49,0,0,.106,.095,.10)
    for(const dx of [-.65,.65])box(p,'iron',x+dx,height+.33,z+1.05,.06,.53,.08)
    const queue=Array.from({length:3},(_,j)=>{const item=group(g);crate(item,0,0,0,.38,tint(i));return item})
    return(q,t,s)=>{const release=s.events.find(e=>e.lane===i&&e.ok)
     arm.rotation.x=(t-Math.round(w.times[i]))*PI/2
     arm.position.z=1.05+.165*Math.sin(arm.rotation.x)
     queue.forEach((item,j)=>{const head=.90*Math.min(q,1.05),u=release?clamp((t-release.end)/1.15):0
      const exit=release&&j===0?clamp((t-release.end-1.15)/.74):0
      item.position.set(j===0?-x*u+(i?.25:-.25)*exit:.09*(j%2),j===0?(.69-height)*u:0,
       j===0?mix(head,1.98,u)+.54*exit:head-j*.60+.42*u)})}
   });portsAt(x,height+.25,z+.99)})
  counter(p,0,1.34,1.13,1.16,.663,'steel')
  for(const d of sides)footing(p,d*.49,1.16,1.25);box(p,'teal',0,1.28,1.16,1.10,.20,.26)
  cabinet(2.86,2.98,1.23,.85,prep);break}
 default:throw Error('Missing environment '+w.family)
 }
 return {ports,signals,update(t,s){for(const update of updates)update(t,s)}}
}
