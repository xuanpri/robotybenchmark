import {T,group,box,cyl,oval,bar,crate,plate,robot,bench,lighting,bake,ring} from '../../assets/kit'
import {lens,v} from '../../src/gate-camera'
import {sites,motion,pickupKinds} from './rules'
import {buildGround} from './grounds'
import {stations,dominoPoint} from './geography'
import {pose,source,targetBase,receiver} from './interaction'
const warm=['orange','lake'],sign=i=>i?1:-1
const water=['crate','ferry','transfer','bottle'],road=['traffic','forklift']
function vessel(g,i){
 oval(g,i?'teal':'marine',0,.12,0,.74,.23,.35)
 box(g,'oak',0,.26,0,1.12,.09,.53);box(g,'milk',-.17,.4,0,.48,.24,.39)
 box(g,warm[i],-.17,.55,0,.55,.06,.45)
}
function freight(g,i,size){
 box(g,warm[i],0,size*.45,0,size,size*.90,size*.82,.025)
 box(g,'milk',0,size*.91,0,size*.18,.025,size*.84)
 box(g,'milk',0,size*.45,size*.42,size*.18,size*.90,.025)
 box(g,'marine',size*.26,size*.58,size*.43,size*.20,size*.16,.025)
}
function makeTarget(g,k,i){
 switch(k){
 case 'traffic':case 'forklift':
  for(const x of [-.42,.4])for(const z of [-.29,.29])cyl(g,'rubber',x,.19,z,.17,.11).rotation.x=Math.PI/2
  box(g,warm[i],0,.35,0,1.19,.27,.57);box(g,'marine',-.12,.58,0,.53,.28,.46)
  if(k==='forklift'){box(g,'iron',.6,.62,0,.09,1,.44);for(const z of [-.17,.17])box(g,'steel',.87,.17,z,.56,.07,.08)}
  break
 case 'rack':
  for(const x of [-.43,.43])for(const z of [-.22,.22])box(g,'iron',x,.69,z,.07,1.35,.07)
  for(const y of [.15,.70,1.22])box(g,'wood',0,y,0,1.02,.08,.59)
  break
 case 'lift':case 'walkway':
  box(g,'teal',0,.11,0,1.36,.19,.75)
  for(const x of [-.56,-.28,0,.28,.56])box(g,'brass',x,.22,0,.045,.035,.72)
  if(k==='walkway'){for(const dx of [-.48,.48])bar(g,'brass',[dx,.21,-.28],[dx,.69,-.28],.042);bar(g,'iron',[-.48,.69,-.28],[.48,.69,-.28],.055)}
  if(k==='lift')bar(g,'steel',[-.58,.24,-.32],[.58,.75,-.32],.06)
  break
 case 'parcel':case 'crate':freight(g,i,.65);break
 case 'ferry':case 'transfer':vessel(g,i);break
 case 'crop':
  for(const x of [-.4,0,.4]){bar(g,'leaf',[x,.03,0],[x,.62,0],.05);oval(g,'sage',x+.12,.52,0,.17,.07,.1);const fruit=oval(g,'#58a443',x,.72,0,.20,.23,.20);fruit.material=fruit.material.clone();fruit.userData.ripe=true}
  break
 case 'carousel':
  cyl(g,'brass',0,.60,0,.035,1.25);oval(g,warm[i],0,.38,0,.48,.18,.17);oval(g,'milk',.33,.62,0,.18,.22,.13)
  for(const x of [-.22,.23])bar(g,'wood',[x,.32,0],[x-.10,.03,0],.05);break
 case 'bottle':cyl(g,warm[i],0,.24,0,.17,.44);cyl(g,'milk',0,.51,0,.084,.17);cyl(g,'oak',0,.62,0,.08,.055);break
 case 'curtain':
  for(let j=0;j<7;j++)box(g,j%2?'linen':warm[i],j*.105-.31,.73,0,.13,1.42,.09)
  break
 case 'domino':
  for(let j=0;j<14;j++){const hinge=group(g,...dominoPoint(i,j));box(hinge,j%3===0?warm[i]:'porcelain',0,.275,0,.12,.55,.35);oval(hinge,'ink',0,.40,.182,.032,.035,.01)}
  break
 case 'tracer':cyl(g,warm[i],0,.13,0,.21,.74).rotation.z=Math.PI/2;break
 }
}
export function frame(e,t=e.state().t){
 const physical=pose(e,t),[x,y,z]=physical.base
 return {...physical,p:e.p,t,x,y,z}
}
export function studio(id,renderer){
 const scene=new T.Scene(),stage=group(scene),kind=sites[id.slice(0,2)][0],wet=water.includes(kind)
 lighting(scene);scene.background=new T.Color(wet?0xc9e5e5:0xdfe7df)
 const supports=buildGround(stage,kind)
 const arms=[],props=[],targets=[]
 for(const i of [0,1]){
  const obj=group(scene);makeTarget(obj,kind,i);targets.push(obj)
  if(kind==='carousel')bar(obj,'brass',[0,1.22,0],[0,2.48,0],.036)

  const prop=group(scene)
  if(kind==='crop'){for(const [x,y] of [[-.13,.10],[.14,.10],[0,.26]])oval(prop,'orange',x,y,0,.15,.14,.15)}
  else if(kind==='tracer'){cyl(prop,'milk',0,.12,0,.16,.24);cyl(prop,warm[i],0,.26,0,.14,.04)}
  else freight(prop,i,.54)
  props.push(prop)
  if(kind==='transfer'){const partner=group(scene);vessel(partner,1-i);arms.push(partner)}
 }
 // Open receiving bins leave both the rim and the delivered article visible.
 const sharedBin=kind==='parcel'||kind==='crop'
 for(const i of sharedBin?[1]:['rack','crate','carousel','bottle','curtain','tracer'].includes(kind)?[0,1]:[]){
  const x=sharedBin?2.45:sign(i)*2.55,z=1.72,w=sharedBin?1.8:.96
  if(kind==='tracer'){cyl(stage,'steel',x,.10,z,.47,.18);ring(stage,'brass',x,.27,z,.35,.046).rotation.x=Math.PI/2;continue}
  if(kind==='bottle'||kind==='carousel'){cyl(stage,'wood',x,.13,z,.42,.22);ring(stage,'oak',x,.33,z,.45,.055).rotation.x=Math.PI/2;for(let n=0;n<10;n++){const a=n*.628;bar(stage,'oak',[x+.38*Math.cos(a),.14,z+.38*Math.sin(a)],[x+.45*Math.cos(a),.33,z+.45*Math.sin(a)],.021)}continue}
  box(stage,'wood',x,.17,z,w,.12,.89)
  for(const dx of [-w/2,w/2])box(stage,warm[i],x+dx,.38,z,.07,.36,.90)
  for(const dz of [-.42,.42])box(stage,warm[i],x,.33,z+dz,w,.18,.06)
 }
 if(kind==='parcel'){box(stage,'teal',0,.17,1.62,.90,.14,.8);box(stage,'brass',0,.35,1.27,.92,.28,.08)}
 // Preserve actual supporting triangles for the wheel-contact audit before material batching.
 stage.updateWorldMatrix(true,true)
 const supportMeshes=[]
 stage.traverse(o=>{if(o.isMesh){const proxy=new T.Mesh(o.geometry,o.material);proxy.matrixAutoUpdate=false;proxy.matrixWorld.copy(o.matrixWorld);supportMeshes.push(proxy)}})
 bake(stage)
 const body=robot(scene,0,2.2,.95),wrist=group(scene),cart=group(scene)
 const fingers=[-.21,.21].map(dx=>{const g=group(wrist,dx,0,0);box(g,'iron',0,.26,0,.09,.52,.12);box(g,'brass',-dx*.34,.04,0,.22,.07,.17);return g})
 box(wrist,'orange',0,.54,0,.66,.13,.23)
 const boom=bar(scene,'steel',[0,0,0],[0,1,0],.075),up=v(0,1,0)
 box(cart,'teal',0,.20,0,.78,.14,.84);crate(cart,0,.28,0,.58)
 for(const dx of [-.36,.36]){bar(cart,'steel',[dx,.22,.38],[dx,.65,.57],.045)
 for(const dz of [-.33,.33])cyl(cart,'rubber',dx,.12,dz,.13,.12).rotation.z=Math.PI/2}
 bar(cart,'steel',[-.36,.65,.57],[.36,.65,.57],.055)
 const harvestBasket=group(scene);harvestBasket.visible=kind==='crop'
 if(kind==='crop'){box(harvestBasket,'wood',0,-.04,0,.67,.08,.54)
 for(const dx of [-.33,.33])box(harvestBasket,'brass',dx,.08,0,.05,.22,.54)
 for(const dz of [-.26,.26])box(harvestBasket,'brass',0,.08,dz,.67,.15,.04)}
 const divider=box(scene,'orange',0,0,0,.14,.72,.57)
 const mast=group(body);cyl(mast,'steel',0,1.4,0,.045,.66)
 const full=lens(v(...stations[kind][2]),v(0,.60,-.32),48),limited=lens(v(0,1,0),v(0,0,0),63)
 for(const c of [full,limited]){c.aspect=1.6;c.updateProjectionMatrix()}
 const shade=oval(scene,'#54594d',0,.008,0,.40,.009,.30);shade.material=new T.MeshBasicMaterial({color:0x28332e,transparent:true,opacity:.26,depthWrite:false})
 for(const o of [body,wrist,boom,cart,harvestBasket,divider,shade,...targets,...props,...arms])o.traverse(n=>n.castShadow=false)
 scene.traverse(n=>{if(n.isDirectionalLight)n.shadow.mapSize.set(1024,1024)})
 renderer.shadowMap.needsUpdate=true
 const mask=new T.MeshBasicMaterial({color:0xff00ff})
 const originals=targets.map((g,i)=>{const m=[];for(const obj of [g,props[i]])obj.traverse(o=>{if(o.isMesh)m.push([o,o.material])});return m})
 function sync(f){
  const {p,t,x,y,z,yaw,state,hand,loads,stroke}=f
  shade.position.set(x,.008,z);body.position.set(x,y-.00475,z);body.rotation.y=Math.PI-yaw
  const usingHand=pickupKinds.has(kind)||['crop','parcel','domino'].includes(kind)
  wrist.visible=boom.visible=usingHand
  if(stroke){body.rotation.y=usingHand?Math.atan2(hand[0]-x,hand[2]-z):Math.PI}
  wrist.position.fromArray(hand);const shoulder=v(x,y+.78,z),tip=v(hand[0],hand[1]+.55,hand[2])
  const axis=tip.clone().sub(shoulder);boom.position.copy(shoulder).lerp(tip,.5);boom.scale.y=axis.length();boom.quaternion.setFromUnitVectors(up,axis.normalize())
  const closed=state.held!=null||stroke?.a==='deliver'&&stroke.f<1
  const gap=closed?.24:.34
  fingers.forEach((finger,i)=>finger.position.x=sign(i)*gap)
  cart.visible=road.includes(kind)||kind==='lift'
  cart.position.set(x,y,z-.55);harvestBasket.position.set(x+.35,.64,z-.52)
  divider.visible=kind==='domino';divider.position.set(hand[0],hand[1]+.36,hand[2])
  limited.position.set(x,y+1.55,z)
  const gaze=v(x+Math.sin(yaw),y+1.55-.23,z-Math.cos(yaw))
  if(stroke&&usingHand){const blend=Math.sin(Math.PI*stroke.f);gaze.lerp(v(...hand),blend*blend)}
  limited.lookAt(gaze)
  targets.forEach((g,i)=>{
   const q=motion(p,i,t),phase=(t-1)/(p.arrivals[i]-1),lane=-.2-1.65*i
   g.position.fromArray(targetBase(p,i,t));g.rotation.set(0,0,0)
   switch(kind){
   case 'transfer':arms[i].position.set(-g.position.x,.14,lane-.63);break
   case 'crop':g.traverse(m=>{if(!m.userData.ripe)return
    const growth=.5+.5*Math.tanh((phase-.60)*1.27)
    m.material.color.setHSL(.36-.355*growth,.82,.31+.20*growth)
    m.scale.set(.14+.16*growth,.16+.15*growth,.14+.16*growth);m.position.y=.85-.17*growth
   });break
   case 'carousel':case 'bottle':g.rotation.y=-q;break
   case 'curtain':g.scale.x=.75+.55*Math.abs(q);break
   case 'domino':g.position.set(0,0,0);g.children.forEach((h,j)=>h.rotation.z=-1.35*Math.min(1,Math.max(0,phase*8+2-j)));break
   }
   const objectIsTarget=['parcel','crate','bottle'].includes(kind)
   const separate=['rack','curtain','carousel','crop','transfer','tracer'].includes(kind)
   props[i].visible=separate
   // A sampled aliquot appears in its cup when the sampler enters the flow.
   if(kind==='tracer')props[i].visible=!!loads[i]||stroke?.i===i&&stroke.a==='act'
   if(objectIsTarget&&loads[i])g.position.fromArray(loads[i])
   if(separate)props[i].position.fromArray(loads[i]??source(p,i,t))
   if(kind==='crop')g.scale.y=loads[i]?.70:1

  })
 }
 function render(eye,masked=[]){body.visible=eye==='full';for(const i of masked)for(const [o] of originals[i])o.material=mask
  renderer.render(scene,eye==='full'?full:limited)
  for(const i of masked)for(const [o,m] of originals[i])o.material=m
  return renderer.domElement
 }
 function wheelContact(f){
  const ray=new T.Raycaster(),points=[]
  for(const dx of [-.285,.285]){
   const off=v(dx,0,0).applyAxisAngle(v(0,1,0),body.rotation.y)
   ray.set(v(f.x+off.x,f.y+.07,f.z+off.z),v(0,-1,0));ray.far=1.5
   const surfaces=kind==='ferry'?[...supportMeshes,...targets]:supportMeshes
   if(kind==='ferry')for(const boat of targets)boat.updateMatrixWorld(true)
   const hits=ray.intersectObjects(surfaces,true)
   points.push(hits.length?f.y-hits[0].point.y:null)
  }
  return points
 }
 return {sync,render,wheelContact,dispose(){stage.traverse(o=>{if(o.isMesh&&o.geometry.userData?.merged)o.geometry.dispose()});mask.dispose()}}
}
export function device(){const r=new T.WebGLRenderer({antialias:true,preserveDrawingBuffer:true});r.setSize(512,320,false);r.shadowMap.enabled=true;r.shadowMap.type=T.PCFSoftShadowMap;r.shadowMap.autoUpdate=false;r.shadowMap.needsUpdate=true;return r}
