// One hinged cold box travels from the dispenser to the display and sealing cradle.
import {group,box,cyl,oval,bar} from './fittings'
import {clamp,mix} from './tasks'
const lerp=(a,b,f)=>a.map((v,i)=>mix(v,b[i],f))
export function gelato(g,i){
 const cream=i?'#c79279':'#fff0cc'
 cyl(g,'wood',0,.09,0,.115,.18,.19,24)
 for(let j=0;j<12;j++){
  const a=j*Math.PI/6
  bar(g,'oak',[.117*Math.cos(a),.025,.117*Math.sin(a)],[.18*Math.cos(a+.32),.17,.18*Math.sin(a+.32)],.009)}
 const scoop=group(g,0,.18,0)
 oval(scoop,cream,0,.11,0,.235,.215,.23)
 for(let j=0;j<9;j++){const a=j*2.4;oval(scoop,cream,.155*Math.cos(a),.044+.018*Math.sin(j),.155*Math.sin(a),.101,.077,.092)}
 for(let j=0;j<7;j++){const a=j*2.4,r=.06+j*.018;oval(scoop,'#714c38',r*Math.cos(a),.11+.215*Math.sqrt(1-(r/.235)**2),r*Math.sin(a),.021,.014,.018)}
 return q=>{scoop.scale.set(1+.22*q,Math.max(.42,1.14-.42*q),1+.15*q)}
}
export function packing(scene,e,plan,targets){
 const carton=group(scene),wide=e.w.l2?1.31:.80,d=.87,h=.63
 box(carton,'porcelain',0,.032,0,wide,.065,d,.025)
 for(const sign of [-1,1]){
  box(carton,'lake',sign*(wide/2-.023),h/2,0,.05,h,d,.016)
  box(carton,'teal',0,h/2,sign*(d/2-.023),wide,h,.05,.016)}
 carton.rotation.y=plan.yaw
 const hinge=group(carton,0,h,-d/2)
 box(hinge,'porcelain',0,0,d/2,wide+.025,.061,d+.02,.022)
 box(hinge,'orange',0,0,d+.016,.14,.075,.043,.018)
 const dock=plan.point([2.85,.89,2.81])
 const home=targets.map(g=>g.position.toArray())
 return (t,pose)=>{
  const events=e.history,prep=events.find(r=>r.a==='prepare'),delivery=events.find(r=>r.a==='deliver')
  const progress=r=>r?clamp((t-r.before.t)/(r.after.t-r.before.t)):0
  const held=[pose.base[0],.77,pose.base[2]-.46]
  // At the blind preparation station the box is held on the operator's forward side.
  const first=events.find(r=>['left','right'].includes(r.a))
  const station=plan.station,ready=plan.point([2.83,.77,2.48])
  const turn=clamp(progress(first)*2)
  held[0]+=mix(ready[0]-station[0],0,turn)
  held[2]+=mix(ready[2]-station[2]+.46,0,turn)
  let position=lerp(dock,held,clamp((progress(prep)-.67)/.33))
  const drop=progress(delivery);position=lerp(position,dock,clamp((drop-.64)/.26))
  carton.position.fromArray(position);hinge.rotation.x=-1.78*(1-clamp((drop-.82)/.18))
  for(let i=0;i<targets.length;i++){
   const action=events.find(r=>r.a===(i?'right':'left')),f=progress(action),u=clamp((f-.52)/.48)
   const offset=e.w.l2?(i?.30:-.30):0
   const inside=[position[0]+offset*Math.cos(plan.yaw),position[1]+.069,position[2]-offset*Math.sin(plan.yaw)]
   const loc=lerp(home[i],inside,u);loc[1]+=.43*Math.sin(Math.PI*u)
   targets[i].position.fromArray(loc)
   if(f>.52&&f<1){pose.tip=[loc[0]+.14,loc[1]+.14,loc[2]];pose.aim=loc}
  }
  if(prep&&t>=prep.before.t+1.6&&(!events.some(r=>['left','right'].includes(r.a)&&t>r.before.t)||drop>0))pose.aim=[position[0],position[1]+.20,position[2]]
 }
}
