import {group,box,bar,cyl,oval,crate,wheel,counter,laneX,sides} from './fittings'
import {clamp,mix,lockLevel} from './tasks'

// One vessel. The two successful valve events identify its entry and exit.
// A closed gate cannot be crossed. Rewind uses only completed valve operations.
export function passage(t,events){
 const [entry,exit]=events.filter(e=>e.ok&&e.end<=t)
 const a=entry?t-entry.end:0,b=exit?t-exit.end:0
 const side=entry?laneX(entry.lane):0
 const x=side*(clamp(a/.75)-2*clamp((b-.38)/1.42))
 const z=1.12-2.02*clamp((a-.75)/1.49)-2.93*clamp((b-1.99)/1.92)
 return {x,z,heading:Math.PI/2*Math.sign(side)*(-1+clamp(a/.75)+clamp((a-2.24)/.52)-clamp((b-1.70)/.29)),
  inlet:i=>entry?.lane===i?clamp(a/.55)*clamp((2.95-a)/.5):0,
  outlet:i=>exit?.lane===i?clamp((b-1.74)/.5):0,
  centre:clamp(b/.38)*clamp((2.47-b)/.52)}
}
export function doubleLock(p,prep,w,ports,signals,updates){
 const z=-.9
 function gate(x,z,width,angle,open){
  const g=group(p,x,.43,z);g.rotation.y=angle
  box(g,'teal',0,0,0,width,.88,.11,.018)
  for(const y of [-.34,.36])box(g,'oak',0,y,.068,width,.085,.055)
  for(const s of sides)bar(g,'brass',[0,-.31,.09],[s*width*.47,.32,.09],.028)
  updates.push((t,s)=>g.position.y=.43-.95*open(passage(t,s.events)))
 }
 // Sliding gates retract into the sill, outside the hull envelope.
 for(const i of [0,1]){
  const x=laneX(i)
  ports.push([x,.76,.05])
  for(const side of sides){
   const xx=x+side*1.12
   for(const end of sides){
    const dz=side===Math.sign(x)?1.60:.73,zz=z+end*(1.61-dz/2)
    box(p,'concrete',xx,.40,zz,.21,.86,dz)
    box(p,'wood',xx,.85,zz,.24,.07,dz)
    cyl(p,'iron',xx,.6,z+end*1.60,.10,1.22)
    cyl(p,'brass',xx,1.21,z+end*1.60,.13,.05)
   }
  }
  gate(x,.70,2.04,0,r=>r.inlet(i))
  gate(x,-2.50,2.04,0,r=>r.outlet(i))
  const pool=group(p,x,0,z)
  signals.push(pool)
  box(pool,'water',0,-.056,0,2.04,.112,3.12)
  const gauge=x+Math.sign(x)*.94
  box(p,'marine',gauge,.59,-.32,.11,1.03,.12)
  for(let j=0;j<9;j++)box(p,'milk',gauge,.21+j*.096,-.25,.104,.025,.035)
  box(pool,'orange',gauge-x,0,.70,.23,.074,.095)
  updates.push((t,s)=>pool.position.y=lockLevel(w,i,t,s.events))
 }
 for(const end of sides){
  box(p,'concrete',0,.39,z+end*1.255,.71,.85,.71)
  box(p,'wood',0,.84,z+end*1.255,.76,.07,.74)
 }
 box(p,'water',0,.58,z,1.03,.10,1.77)
 gate(0,z,1.77,Math.PI/2,r=>r.centre)
 const boat=group(p)
 boat.scale.set(.96,.96,.78)
 oval(boat,'marine',0,.035,0,.32,.14,.57)
 box(boat,'oak',0,.169,0,.58,.084,.97,.042)
 box(boat,'porcelain',0,.34,.23,.46,.26,.33,.045)
 box(boat,'lake',0,.36,.054,.38,.13,.03)
 box(boat,'teal',0,.50,.23,.53,.066,.42)
 crate(boat,0,.21,-.20,.35)
 for(const side of sides)cyl(boat,'iron',side*.20,.25,-.40,.032,.086)
 counter(prep,2.9,2.97,1.05,.91,.91)
 const lever=group(prep,2.90,1.06,2.54)
 wheel(lever,0,0,0)
 box(lever,'porcelain',0,.19,.04,.066,.096,.045)
 updates.push((t,s)=>{
  const v=passage(t,s.events)
  boat.position.set(v.x,.63,v.z);boat.rotation.y=v.heading
  lever.rotation.z=s.events.filter(e=>e.ok).reduce((a,e)=>a+(e.lane?-1:1)*clamp((t-e.end)*2)*1.72,0)
 })
}
