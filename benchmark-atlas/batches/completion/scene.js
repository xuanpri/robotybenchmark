import {fitted} from '../../style-review/palette/places'
import {servicePose,handledParts,garageDeck} from '../../style-review/process-motion'
import {refit,revised,framing} from '../../style-review/layout/refit'
import {decorate,enabled} from '../../style-review/range'
import {milkService} from '../../style-review/logic/kitchen'
import {packing} from './ice'
import {T,robot,lighting,pot} from '../../assets/kit'
import {coffeeService} from './coffee'
import {architecture} from './architecture'
import {layout} from './geography'
import {mechanisms} from './actuation'
import {finishes} from './finishes'
import {apparatus} from './environments'
import {group,box,cyl,bar,oval,crate,counter,footing,walkway,rail} from './fittings'
import {clamp,mix,liftHeight} from './tasks'
import {replay,caption} from './runner'
const v=(x,y,z)=>new T.Vector3(x,y,z)
const move=(a,b,f)=>a.map((x,i)=>mix(x,b[i],f))
const route=(points,u)=>{
 const lengths=points.slice(1).map((p,i)=>Math.hypot(...p.map((x,j)=>x-points[i][j])))
 let distance=clamp(u)*lengths.reduce((a,b)=>a+b,0)
 for(let i=0;i<lengths.length;i++){if(distance<=lengths[i]&&lengths[i])return move(points[i],points[i+1],distance/lengths[i]);distance-=lengths[i]}
 return points.at(-1)
}
const outdoor=new Set(['rail','lock','orchard','shade','spray','swing','laundry'])
const home=new Set(['milk','coffee','ice','bath','laundry','feeder'])
const freight=new Set(['rail','press','spray','swing','garage','collapse','power','queue'])
const collecting=new Set(['ice','orchard','forge','feeder','laundry','coffee','fluid','arms','pinball','coaster'])
function shell(p,w,plan){
 const k=w.family,open=outdoor.has(k),floor=home.has(k)?'porcelain':open?'sage':'concrete'
 box(p,'marine',0,-.25,.35,8.60,.24,7.16,.09);box(p,floor,0,-.075,.35,8.56,.15,7.12,.08)
 if(home.has(k)){
  box(p,'linen',0,.87,-3.09,8.52,1.73,.12);box(p,'wood',0,.13,-2.99,8.53,.17,.11)
  for(let j=0;j<14;j++)box(p,j%4?'porcelain':'sage',-3.9+j*.60,.58,-2.99,.58,.44,.06,.012)
  for(const x of [-2.45,-.05,2.35]){box(p,'oak',x,1.67,-2.96,2.12,.13,.16);box(p,'glass',x,1.35,-3.00,1.96,.46,.06)}
 }else if(['orchard','shade','spray'].includes(k)){
  for(const x of [-3.58,3.58]){walkway(p,x,-.94,.40,3.12,'clay');for(const z of [-2.31,-1.5,-.69,.12])pot(p,x,.06,z,.53)}
  for(let j=0;j<5;j++)box(p,'oak',-3.56+j*1.52,.10,-2.87,1.49,.17,.18)
 }else if(['garage','lift','smoke','power'].includes(k)){
  for(const x of [-3.68,0,3.68]){footing(p,x,-2.81,2.25);box(p,'brass',x,.43,-2.71,.16,.14,.05)}
  box(p,'concrete',0,2.26,-2.81,7.9,.30,.37);bar(p,'steel',[-3.73,1.88,-2.84],[3.73,1.88,-2.84],.055)
 }else if(['gear','press','forge','arms','pendulum','fluid','queue'].includes(k)){
  box(p,'teal',0,.44,-2.85,7.71,.88,.14);for(const x of [-3.54,-1.84,0,1.84,3.54])footing(p,x,-2.83,1.12)
  for(const y of [.32,.62])bar(p,'steel',[-3.68,y,-2.70],[3.65,y,-2.70],.043)
 }
 // Access strip terminates at the operator's side of the equipment.
 const [ox,,oz]=plan.here,[wx,,wz]=plan.station
 const strip=group(p,(wx+ox)/2,0,(wz+oz)/2);strip.rotation.y=-Math.atan2(wz-oz,wx-ox)
 if(!fitted(w.site)&&!revised(w.site))walkway(strip,0,0,Math.hypot(wx-ox,wz-oz)+.64,.76,open?'concrete':home.has(k)?'wood':'iron')

}
function luggage(p,k){
 const g=group(p)
 if(freight.has(k)){box(g,'teal',0,.16,0,.56,.10,.53,.022);for(const x of [-.23,.23])for(const z of [-.2,.2])cyl(g,'rubber',x,.09,z,.086,.06).rotation.z=Math.PI/2
  if(k==='lock')oval(g,'oak',0,.31,0,.22,.12,.34)
  else crate(g,0,.23,0,.39)
 }else if(['milk','coffee','bath','fluid','feeder'].includes(k)){cyl(g,'porcelain',0,.10,0,.105,.19,.13);cyl(g,'ink',0,.202,0,.105,.015)}
 else if(k==='gear'||k==='pendulum'){cyl(g,'steel',0,.10,0,.055,.23);box(g,'brass',0,.24,0,.18,.07,.14,.02)}
 else box(g,['laundry','ice','orchard'].includes(k)?'oak':'steel',0,.075,0,.36,.14,.25,.025)
 return g
}

export function rig(e,renderer,inspectTrajectory){
 const {w}=e,scene=new T.Scene(),ground=group(scene);const plan=layout(w.family),{here,station}=plan
 const prep=group(ground,...plan.point([0,0,0]));prep.rotation.y=plan.yaw
 lighting(scene);shell(ground,w,plan);architecture(ground,w);finishes(ground,w,prep)
 if(enabled(w.site))decorate(ground,w.site)
 refit(ground,w.site,prep,w.l2)
 const env=apparatus(ground,w,prep),body=robot(scene,0,0,.94),hand=group(scene),load=luggage(scene,w.family)
 const reviewed=enabled(w.site)
 const handling=w.family==='milk'?milkService(scene,e,plan):reviewed?handledParts(scene,e,env.signals,env.ports,plan):null
 const pack=w.family==='ice'?packing(scene,e,plan,env.signals):null
 const coffee=w.family==='coffee'?coffeeService(scene,e,plan):null
 const respond=mechanisms(scene,w,env.ports,plan)
 cyl(body,'steel',0,1.34,0,.046,.53);box(body,'porcelain',0,1.59,0,.25,.14,.20,.025);box(body,'ink',0,1.59,.101,.17,.071,.02)
 const link=bar(scene,'steel',[0,0,0],[0,1,0],.045),axis=v(0,1,0)
 box(hand,'orange',0,0,0,.34,.10,.13,.025);for(const d of [-1,1])box(hand,'iron',d*.13,-.057,.045,.046,.13,.16,.011)
 const full=new T.PerspectiveCamera(39,1.6,.035,80),limited=new T.PerspectiveCamera(70,1.6,.035,80)
 const eyes={milk:[-3.8,4.9,7.6],coffee:[3.6,6.9,6.7],forge:[-3.7,4.6,7.7],arms:[3.7,5.1,7.7],press:[3.1,5.4,7.9],orchard:[-3.9,5.1,7.8],bath:[-3.5,6.7,7.3],laundry:[3.7,5.0,8.2],feeder:[-4.1,4.9,8.1],spray:[-3.0,6.1,7.7],swing:[3.2,5.3,7.6],smoke:[-2.9,7.8,6.0],collapse:[3.0,7.3,7.0],queue:[-3.4,6.3,7.5],rail:[2.4,8.9,5.7],lock:[4,8.5,6.3],garage:[3.5,8.8,6],shade:[4.4,7.8,7.3],pendulum:[3.8,4.4,8],ice:[3.3,6.2,7.6],coaster:[4.5,5.4,7.4],pinball:[3.8,7.2,7.3]}
 full.position.set(...(eyes[w.family]||[4.3,6.25,8.0]));full.lookAt(.12,.65,.20)
 if(fitted(w.site)){
  const wide=['rail','smoke','garage'].includes(w.family)
  full.lookAt(0,wide?.65:.79,wide?.25:-.15)
  full.fov=wide?40:36
  full.updateProjectionMatrix()
 }
 const lens=revised(w.site)&&framing[w.site.slice(0,2)]
 if(lens){full.position.set(...lens[0]);full.lookAt(...lens[1]);full.fov=lens[2];full.updateProjectionMatrix()}
 for(const moving of [body,hand,load,link,...env.signals])moving.traverse(o=>{o.castShadow=false})
 // Material IDs in the shared kit depend on which gallery card was opened first.
 // Give coincident opaque surfaces a stable drawing order in this scene.
 let drawOrder=0
 scene.traverse(o=>{if(o.isMesh&&!o.material.transparent)o.renderOrder=++drawOrder})
 renderer.shadowMap.needsUpdate=true
 const contexts=['full','limited'],canvases=contexts.map(()=>{const c=document.createElement('canvas');c.width=512;c.height=320;return c})
 let pose
 const targetPoint=index=>env.ports[Math.min(index,env.ports.length-1)]
 function sample(t){
  let base=here,aim=[0,1.05,-1.02],tip=[here[0]+.31,.61,here[2]-.28],state=e.history[0]?.before||e.state(),holding=false
  for(const h of e.history){
   if(t<=h.before.t&&h.before.t>0)break
   const f=clamp((t-h.before.t)/(h.after.t-h.before.t)),a=h.a
   const idx=a==='insulated'||a==='right'||a==='cover1'||a==='cold1'||a==='nozzle1'?1:a==='trigger'?h.before.locked||0:a==='finish'?1:0
   let port=targetPoint(idx)
   if(w.family==='lift'&&['left','right'].includes(a))port=[port[0]+.75,1.04,.27]
   if(w.family==='ice'&&a.startsWith('cold'))port=plan.point([2.85+(idx?.25:-.25),.96,2.81])
   if(w.family==='lock')port=plan.point([2.90,.99,2.54])
   if(w.family==='shade')port=plan.point([2.82+(idx?.19:-.19),.99,2.65])
   if(w.family==='bath')port=plan.point([2.85+(idx?.32:-.32),.83,3.01])
   const from=base,oldtip=tip
   if(a==='prepare'){
    base=route([from,[from[0],0,station[2]],station],f)
    aim=move([0,1.05,-1.02],plan.point([2.86,.91,3.08]),clamp((f-.10)/.58))
    if(w.family==='spray'){
     base=route([from,[-1.65,0,2.35],station],f)
     aim=move(move([0,1.05,-1.02],[base[0]-.31,.28,base[2]+.26],clamp(f*2.5)),plan.point([2.86,.91,3.08]),clamp((f-.66)/.34))
    }
    tip=move(oldtip,plan.point([2.85,.87,2.67]),f);holding=f>.8&&freight.has(w.family)
   }else if(['observe','wait'].includes(a)){/* preserve the last delivered pose */}
   else if(a==='bare'||a==='insulated'||(a.startsWith('cover')||a.startsWith('cold'))){
    const dest=(a.startsWith('cover')||a.startsWith('cold'))?port:plan.point([2.86+(idx?.22:-.22),.94,2.95])
    if(a.startsWith('cover')||a.startsWith('cold')&&w.family!=='ice')base=route([from,[port[0],0,1.7],[port[0],0,port[2]+.65]],f)
    tip=move(oldtip,dest,f);aim=move(aim,dest,f)
   }else if(a==='deliver'){
    port=targetPoint(state.events.at(-1)?.lane??0)
    const stay=['gear','shade','bath','arms','pendulum','coffee','feeder','fluid','lift','forge','coaster','pinball'].includes(w.family)
    const dest=w.family==='lock'?[from[0],0,from[2]+.35]:w.family==='forge'?[-2.93,0,1.50]:stay?(w.family==='lift'?[port[0],0,port[2]-.70]:from):freight.has(w.family)?[from[0],0,Math.max(-2.5,from[2]-.92)]:station
    base=route([from,...(freight.has(w.family)||stay?[]:[[from[0],0,1.74],[station[0],0,1.74]]),dest],f)
    tip=[base[0]+.27,.82,base[2]+(freight.has(w.family)?-.37:.70*f)]
    aim=move(aim,tip,f);holding=collecting.has(w.family)&&f<.92||freight.has(w.family)
   }else{
    const stop=w.family==='shade'?station:w.family==='bath'?plan.point([2.85+(idx?.32:-.32),0,2.33]):w.family==='coffee'?[port[0],0,1.08]:[port[0],0,port[2]+.68]
    if(w.kind==='route'||w.kind==='stage'||w.kind==='bypass'){
     base=route([from,[port[0],0,1.77],[port[0],0,.69],stop],f);tip=[base[0]+.23,.58,base[2]-.44]
    }else{
     base=route([from,[from[0],0,1.73],[stop[0],0,1.73],stop],clamp(f/.78))
     tip=move([base[0]+.25,.61,base[2]-.26],port,clamp((f-.70)/.30))
    }
    aim=move(aim,port,clamp(f*2));holding=freight.has(w.family)||f>=.80&&collecting.has(w.family)
   }
   if(w.family==='lock'&&!['observe','prepare','wait'].includes(a)){
    base=station
    tip=move(oldtip,port,clamp(f*3))
    aim=move(aim,a==='deliver'?[0,.67,-1.89]:port,f)
    holding=false
   }
   if(w.family==='forge'&&['insulated','bare'].includes(a)){
    const grab=plan.point([2.90+(idx?.29:-.32),.97,2.95])
    tip=move(oldtip,grab,f);aim=move(aim,grab,f)
   }
   if(w.family==='lift'&&a==='deliver'){
    const lane=h.before.events[0].lane,end=h.after.t,arrival=w.times[lane]
    const elapsed=h.before.t+f*(end-h.before.t)
    const boarding=clamp((elapsed-arrival)/Math.max(.1,end-arrival))
    base=move(from,[lane?1.52:-1.52,liftHeight(1)+.11,-1.03],boarding)
    tip=[base[0]+.23,base[1]+.63,base[2]-.28]
    aim=[base[0],1.10,-2.0]
   }
   if(reviewed)({base,tip,aim}=servicePose(w,a,f,base,tip,aim,from,oldtip,port,station,route,plan))
   if(w.kind==='exit'&&a==='deliver'){
    // Hold the receiver at the selected outlet until the simulated arrival.
    const arrival=Math.max(h.before.t,w.times[0])
    const u=clamp((t-arrival)/Math.max(.01,h.after.t-arrival))
    base=route([from,[from[0],0,1.73],[station[0],0,1.73],station],clamp((u-.13)/.62))
    const counter=plan.point([2.85,.92,2.96])
    tip=move(move(port,[base[0]+.13,.90,base[2]-.35],clamp(u/.18)),counter,clamp((u-.72)/.28))
    aim=tip
   }
   state=f===1?h.after:h.before
   if(f<1)break
  }
  return {base,aim,tip,state,holding}
 }
 function sync(t){
  pose=sample(t);coffee?.sync(t,pose);pack?.(t,pose)
  env.update(t,pose.state);handling?.(t,pose)
  const {base,aim,tip,state,holding}=pose
  body.position.fromArray(base);body.rotation.y=Math.atan2(aim[0]-base[0],aim[2]-base[2])
  hand.position.fromArray(tip);hand.rotation.y=body.rotation.y
  const shoulder=v(base[0]+.24,(reviewed?base[1]:0)+.68,base[2]),end=v(...tip),direction=end.clone().sub(shoulder)
  link.position.copy(shoulder).lerp(end,.5);link.scale.y=Math.max(.03,direction.length());link.quaternion.setFromUnitVectors(axis,direction.normalize())
  load.visible=holding&&!coffee&&!pack&&!handling&&!(reviewed&&['press','pendulum','gear','coaster','pinball','power','fluid','feeder','queue'].includes(w.family));load.position.set(tip[0],freight.has(w.family)?(reviewed&&w.family==='garage'?garageDeck(tip[0],tip[2]):0):tip[1]-.20,tip[2])
  if(reviewed&&w.family==='garage'){
   load.rotation.x=Math.atan2(garageDeck(tip[0],tip[2]-.20)-garageDeck(tip[0],tip[2]+.20),.40)
  }
  if(w.family==='gear'&&t<=1.75)aim[1]+=.24*clamp((1.75-t)/.75)
  if(w.family==='lift'&&t<=1.75)aim[1]+=1.09*clamp((1.75-t)/.75)
  if(w.family==='milk'&&t<=1.75)aim[1]+=.32*clamp((1.75-t)/.75)
  limited.position.set(base[0],(reviewed?base[1]:0)+1.50+.35*(pose.inspection||0),base[2]);limited.lookAt(...aim)
  respond(t,state,e.history.find(h=>h.before.t<=t&&h.after.t>t),pose)
 }
 function render(eye,mask=[]){
  const fullView=eye==='full';body.visible=fullView;for(const j of mask)env.signals[j].visible=false
  renderer.render(scene,fullView?full:limited)
  const canvas=canvases[fullView?0:1];canvas.getContext('2d').drawImage(renderer.domElement,0,0)
  for(const j of mask)env.signals[j].visible=true
  return canvas
 }
 inspectTrajectory?.(sample,{scene,sync})
 sync(0);render('full');return {sync,render,count:env.signals.length,dispose(){
   scene.traverse(o=>{
    if(o.geometry?.type==='TubeGeometry')o.geometry.dispose()
    if(o.userData?.localMaterial)o.material.dispose()
    if(o.isDirectionalLight)o.shadow.dispose()
   })
   coffee?.dispose();scene.clear()
  }}
}
export function openRun(id,seed,manual,renderer){
 const e=replay(id,seed,manual),r=rig(e,renderer)
 return {end:()=>e.state().t,commands:()=>e.history.map(h=>({action:h.a,start:h.before.t})),actions:e.actions,step:e.step,outcome:()=>e.state().status,caption:a=>caption(e.w,a),draw:t=>{r.sync(t);return [r.render('full'),r.render('limited')]},dispose:r.dispose}
}
