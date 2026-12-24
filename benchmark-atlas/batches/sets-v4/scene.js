import {T,group,box,cyl,oval,bar,crate,plate,robot,bench,lighting,bake,ring} from '../../assets/kit'
import {mixer} from './mixer'
import {cupRack} from './tracer'
import {windowEdges} from './shutters'
import {lens,v} from '../../src/gate-camera'
import {sites,motion,pickupKinds} from './rules'
import {buildGround} from './grounds'
import {stations,dominoPoint} from './geography'
import {pose,source,targetBase,receiver,basketSite,barge} from './interaction'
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
  box(g,warm[i],0,1.27,.314,.46,.24,.037,.016)
  for(let n=0;n<=i;n++)box(g,'porcelain',(n-i/2)*.112,1.27,.337,.057,.161,.02)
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
  const pole=cyl(g,'brass',0,.89,0,.045,1);pole.userData.suspension=true
  oval(g,'porcelain',0,.37,0,.49,.23,.19);oval(g,'oak',-.04,.56,0,.24,.10,.21)
  bar(g,'porcelain',[.22,.43,0],[.40,.77,0],.14);oval(g,'porcelain',.49,.77,0,.20,.13,.12)
  oval(g,'oak',.64,.71,0,.12,.09,.11);oval(g,'clay',.29,.64,0,.08,.23,.13)
  for(const z of [-.13,.13]){oval(g,'porcelain',.41,.93,z*.55,.043,.104,.043);oval(g,'ink',.52,.79,z*.84,.024,.024,.013)
   for(const x of [-.28,.24]){const knee=x+(z>0?.15:-.14);bar(g,'porcelain',[x,.29,z],[knee,.10,z],.057);bar(g,'oak',[knee,.10,z],[knee-.08,-.08,z],.044)}}
  bar(g,'oak',[-.4,.39,0],[-.59,.17,0],.073);break
 case 'bottle':cyl(g,warm[i],0,.24,0,.17,.44);cyl(g,'milk',0,.51,0,.084,.17);cyl(g,'oak',0,.62,0,.08,.055);break
 case 'curtain':
  for(let j=0;j<7;j++)box(g,j%2?'linen':warm[i],j*.105-.31,.73,0,.13,1.42,.09)
  break
 case 'domino':
  for(let j=0;j<14;j++){const hinge=group(g,...dominoPoint(i,j));hinge.visible=i===0||j>=6;box(hinge,j%3===0?warm[i]:'porcelain',0,.275,0,.12,.55,.35);oval(hinge,'ink',0,.40,.182,.032,.035,.01)}
  break
 case 'tracer':cyl(g,warm[i],0,.13,0,.21,.74).rotation.z=Math.PI/2;break
 }
}
export function frame(e,t=e.state().t){
 const physical=pose(e,t),[x,y,z]=physical.base
 let pushYaw=Math.PI
 if(['forklift','traffic','lift'].includes(e.p.kind)){
  const leg=e.history.filter(r=>r.before.t<t&&/^(walk|act|route)/.test(r.a)).at(-1)
  if(leg){
   const at=Math.min(t,leg.after.t),from=pose(e,Math.max(leg.before.t,at-.14)).base,to=pose(e,Math.min(leg.after.t,at+.10)).base
   if(Math.hypot(to[0]-from[0],to[2]-from[2])>.001)pushYaw=Math.atan2(to[0]-from[0],to[2]-from[2])
  }
 }
 return {...physical,p:e.p,t,x,y,z,pushYaw}
}
export function studio(id,renderer,art=null){
 const scene=new T.Scene(),stage=group(scene),kind=sites[id.slice(0,2)][0],wet=water.includes(kind)
 lighting(scene);scene.background=new T.Color(wet?0xc9e5e5:0xdfe7df)
 const mixed=id==='52-L2',supports=buildGround(stage,kind,id)
 const arms=[],props=[],targets=[],innerCurtains=[]
 for(const i of [0,1]){
  const obj=group(scene);if(!mixed)makeTarget(obj,kind,i);targets.push(obj)
  

  if(art?.sideArm&&kind==='bottle'){
   cyl(obj,'brass',0,.534,0,.095,.045)
   ring(obj,'brass',0,.521,.116,.081,.020)
   const strap=ring(obj,'linen',0,.45,0,.106,.019);strap.rotation.x=Math.PI/2
  }
  const prop=group(scene)
  if(kind==='crop'){for(const [x,y] of [[-.13,.10],[.14,.10],[0,.26]])oval(prop,'orange',x,y,0,.15,.14,.15)}
  else if(kind==='tracer'){cyl(prop,'glass',0,.12,0,.16,.24);cyl(prop,warm[i],0,.13,0,.14,.18)}
  else if(art?.sideArm&&kind==='carousel'){
   box(prop,i?'teal':'clay',0,.095,0,.26,.19,.16,.035)
   box(prop,'oak',0,.154,.081,.24,.073,.025,.013)
   ring(prop,'brass',0,.217,0,.056,.013)
  }else if(art?.sideArm&&kind==='curtain'){
   box(prop,'wood',0,.105,0,.34,.20,.25,.026)
   box(prop,'teal',0,.208,0,.36,.052,.26,.016)
   box(prop,'brass',0,.134,.133,.064,.073,.021,.008)
  }else freight(prop,i,kind==='carousel'?.21:.54)
  props.push(prop)
  if(kind==='curtain'&&id.endsWith('L2')){
   const centre=sign(i)*1.45
   bar(stage,'brass',[centre-1.07,1.98,-.42],[centre+1.07,1.98,-.42],.044)
   const drape=group(scene)
   for(let j=0;j<5;j++)box(drape,j%2?'sage':'linen',j*.12-.24,.76,0,.13,1.4,.07)
   for(const [layer,width] of [[obj,.38],[drape,.29]]){
    for(const dx of [-width*.78,0,width*.78]){
     bar(layer,'brass',[dx,1.42,0],[dx,1.84,0],.018)
     ring(layer,'brass',dx,1.84,0,.066,.012).rotation.y=Math.PI/2
    }
    box(layer,'wood',0,.094,0,width*2,.046,.116)
   }
   innerCurtains.push(drape)
  }
  if(kind==='lift'){
   bar(obj,'teal',[.53,.19,.25],[.53,1.68,.25],.039)
   const crank=group(obj,.53,1.56,.25)
   cyl(crank,'marine',0,0,0,.24,.104).rotation.x=Math.PI/2
   box(crank,warm[i],.092,0,.069,.25,.093,.047)
   obj.userData.crank=crank
  }
  if(kind==='transfer'){
   obj.scale.x=2.95
   for(const dx of [-.42,.42])box(obj,'oak',dx,.32,0,.27,.05,.56)
  }
 }
 // Open receiving bins leave both the rim and the delivered article visible.
 const sharedBin=kind==='parcel'||kind==='crop'
 for(const i of sharedBin||['rack','carousel','bottle','curtain','tracer'].includes(kind)?[1]:['rack','crate','carousel','bottle','curtain','tracer'].includes(kind)?[0,1]:[]){
  const x=kind==='parcel'?3.44:sharedBin?2.45:basketSite(kind,i,id)[0],z=kind==='parcel'?-.60:sharedBin?1.72:basketSite(kind,i,id)[1],w=sharedBin?1.8:.96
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
 const manifold=mixed?mixer(scene,targets,props):null
 if(art)art.dress(stage,kind,targets,id)
 const inspectRays=art?.probe?.(stage,targets)
 bake(stage)
 const rescueBeam=kind==='crate'&&art?.rescue?group(scene):null
 if(rescueBeam){
  box(rescueBeam,'teal',0,3.21,-.16,.13,.13,5.07)
  for(const z of [-2.65,2.33])cyl(rescueBeam,'iron',0,3.18,z,.10,.21).rotation.x=Math.PI/2
 }
 const shipCrane=kind==='transfer'&&art?.shipCrane?group(scene):null
 if(shipCrane){
  box(shipCrane,'teal',0,3.10,0,6.57,.18,.17)
  for(const x of [-3.20,3.20])box(shipCrane,'steel',x,3.01,0,.32,.13,.29)
 }
 const gate=group(scene,.52,.86,-.60),selector=group(scene,.54,.70,.29)
 if(kind==='parcel'){
  box(gate,'brass',.32,0,0,.75,.18,.08)
  bar(selector,'steel',[0,0,0],[0,.29,0],.046);oval(selector,'orange',0,.32,0,.084,.084,.084)
 }
 const body=robot(scene,0,2.2,.95),wrist=group(scene),cart=group(scene)
 const fingers=[-.21,.21].map(dx=>{const g=group(wrist,dx,0,0);box(g,'iron',0,.26,0,.09,.52,.12);box(g,'brass',-dx*.34,.04,0,.22,.07,.17);return g})
 box(wrist,'orange',0,.54,0,.66,.13,.23)
 const boom=bar(scene,'steel',[0,0,0],[0,1,0],.075),up=v(0,1,0)
 const elbow=art?.sideArm?oval(scene,'teal',0,0,0,.095,.095,.095):null
 const upper=elbow?bar(scene,'porcelain',[0,0,0],[0,1,0],.064):null
 if(elbow){elbow.castShadow=false;upper.castShadow=false}
 box(cart,'teal',0,.20,0,.78,.14,.84);crate(cart,0,.28,0,.58)
 for(const dx of [-.36,.36]){bar(cart,'steel',[dx,.22,.38],[dx,.65,.57],.045)
 for(const dz of [-.33,.33])cyl(cart,'rubber',dx,.12,dz,.13,.12).rotation.z=Math.PI/2}
 bar(cart,'steel',[-.36,.65,.57],[.36,.65,.57],.055)
 if(art)art.cartLoad(cart,kind)
 const harvestBasket=group(scene);harvestBasket.visible=kind==='crop'
 if(kind==='crop'){box(harvestBasket,'wood',0,-.04,0,.67,.08,.54)
 for(const dx of [-.33,.33])box(harvestBasket,'brass',dx,.08,0,.05,.22,.54)
 for(const dz of [-.26,.26])box(harvestBasket,'brass',0,.08,dz,.67,.15,.04)}
 const divider=box(scene,'orange',0,0,0,.14,.72,.57)
 const mast=group(body);cyl(mast,'steel',0,1.4,0,.045,.66)
 const head=group(body)
 box(head,'porcelain',0,0,0,.204,.15,.178,.022)
 box(head,'ink',0,0,.092,.15,.079,.02)
 const moveFittings=art?.movingFittings(scene,kind)
 const full=lens(v(...stations[kind][2]),v(0,.60,-.32),48),limited=lens(v(0,1,0),v(0,0,0),63)
 art?.panorama?.(full,kind)
 if(mixed){
  full.position.set(5.12,9.12,-5.85)
  full.lookAt(.04,.85,-.49)
  full.fov=38
 }
 art?.workLens?.(limited,kind)
 for(const c of [full,limited]){c.aspect=1.6;c.updateProjectionMatrix()}
 const shade=oval(scene,'#54594d',0,.008,0,.40,.009,.30);shade.material=new T.MeshBasicMaterial({color:0x28332e,transparent:true,opacity:.26,depthWrite:false})
 for(const o of [body,wrist,boom,cart,harvestBasket,divider,shade,...targets,...props,...arms])o.traverse(n=>n.castShadow=false)
 scene.traverse(n=>{if(n.isDirectionalLight)n.shadow.mapSize.set(1024,1024)})
 renderer.shadowMap.needsUpdate=true
 const mask=new T.MeshBasicMaterial({color:0xff00ff})
 const originals=targets.map((g,i)=>{const m=[];for(const obj of [g,props[i],...(innerCurtains[i]?[innerCurtains[i]]:[])])obj.traverse(o=>{if(o.isMesh)m.push([o,o.material])});return m})
 const signalMeshes=targets.map((g,i)=>{
  const meshes=[]
  for(const obj of [g,...(kind==='curtain'&&innerCurtains[i]?[innerCurtains[i]]:[])])obj.traverse(o=>{
   if(o.isMesh&&(kind!=='crop'||o.userData.ripe))meshes.push([o,o.material])
  })
  return meshes
 })
 function sync(f){
  const {p,t,x,y,z,yaw,state,hand,loads,stroke}=f
  moveFittings?.(f)
  shade.position.set(x,.008,z);body.position.set(x,y-.00475,z);body.rotation.y=Math.PI-yaw
  const usingHand=pickupKinds.has(kind)||['crop','parcel','domino'].includes(kind)
  wrist.visible=boom.visible=usingHand;wrist.scale.setScalar(kind==='transfer'?.74:.48)
  if(stroke&&usingHand)body.rotation.y=Math.atan2(hand[0]-x,hand[2]-z)
  wrist.position.fromArray(hand);const shoulder=kind==='transfer'?v(state.route===1?1.65:-1.05,2.68,-1.26):v(x,y+.78,z),tip=v(hand[0],hand[1]+.55,hand[2])
  if(shipCrane){
   const working=stroke?.a==='act'||stroke?.a==='deliver'||state.held!=null
   const hook=working?hand:[-2.90,1.96,-1.18]
   wrist.position.fromArray(hook);shipCrane.position.z=hook[2]
   shoulder.set(hook[0],3.04,hook[2]);tip.set(hook[0],hook[1]+.26,hook[2])
  }
  if(rescueBeam){
   const engaged=stroke?.a==='act'||stroke?.a==='deliver'||state.held!=null
   const hook=engaged?hand:[3.96,2.55,2.05]
   wrist.position.fromArray(hook);shoulder.set(hook[0],3.22,hook[2]);tip.set(hook[0],hook[1]+.25,hook[2])
   rescueBeam.position.x=hook[0]
  }
  if(elbow){
   const yrot=body.rotation.y,dx=Math.cos(yrot),dz=-Math.sin(yrot)
   shoulder.set(x+.28*dx,y+.74,z+.28*dz)
   tip.set(hand[0],hand[1]+wrist.scale.y*.54,hand[2])
   elbow.position.copy(shoulder).lerp(tip,.46)
   elbow.position.x+=.24*dx;elbow.position.z+=.24*dz
   elbow.position.y=Math.max(shoulder.y,tip.y)+.20
   const arm=elbow.position.clone().sub(shoulder)
   upper.position.copy(shoulder).lerp(elbow.position,.5);upper.scale.y=arm.length()
   upper.quaternion.setFromUnitVectors(up,arm.normalize())
   shoulder.copy(elbow.position)
  }
  const axis=tip.clone().sub(shoulder);boom.position.copy(shoulder).lerp(tip,.5);boom.scale.y=axis.length();boom.quaternion.setFromUnitVectors(up,axis.normalize())
  const closed=state.held!=null||stroke?.a==='deliver'&&stroke.f<1
  const gap=closed?.24:.34
  fingers.forEach((finger,i)=>finger.position.x=sign(i)*gap)
  cart.visible=road.includes(kind)||kind==='lift'
  if(cart.visible){
   body.rotation.y=f.pushYaw;cart.rotation.y=f.pushYaw-Math.PI
   cart.position.set(x+.73*Math.sin(f.pushYaw),y,z+.73*Math.cos(f.pushYaw))
  }
  harvestBasket.position.set(x+.35,.64,z-.52)
  divider.visible=kind==='domino';divider.position.set(hand[0],hand[1]+.36,hand[2])
  // Retract the raised observation head before entering the work bay.
  const height={forklift:1.48,rack:1.87,parcel:1.32,traffic:1.45,lift:1.19,ferry:1.49,walkway:.61,crop:.90,curtain:1.01,tracer:1.82,bottle:.82,carousel:.64}[kind]||0
  const extension=height*Math.max(0,Math.min(1,(1.75-t)/.75))
  mast.scale.y=1+extension/.66
  mast.position.y=-1.07*extension/.66
  head.visible=extension>.02;head.position.y=1.67+extension
  limited.position.set(x,y+1.48+extension,z)
  const gaze=v(...f.gaze)
  if(stroke&&usingHand&&kind!=='parcel'){gaze.y=Math.max(.30,gaze.y)}
  art?.aim?.(gaze,f)
  if(extension){
   const initial={forklift:[-2.56,.59,-.97],rack:[-2.35,.87,-.98],parcel:[-2.07,.76,-.58],traffic:[-1.48,.48,-.97],lift:[-.35,.17,-1.22],ferry:[1.17,.77,-2.02],walkway:[-1.32,.75,-1],crop:[0,.87,-.87],curtain:[-.02,.84,-.24],tracer:[-2.28,1,-1.60],bottle:[-2.80,.28,-1.6],carousel:[.18,1.07,-1.17]}[kind]
   gaze.lerp(v(...initial),extension/height)
  }
  if(kind==='ferry'&&t>1.25&&!stroke)gaze.set(x+.53,.44,z+.31)
  if(kind==='bottle'&&t>=2&&!stroke)gaze.set(x+.72,.19,z+.63)
  if(kind==='transfer'&&stroke){
   limited.position.y+=1.26*Math.min(1,stroke.f*4+(stroke.a==='deliver'?1:0))
   gaze.fromArray(hand)
  }
  if(kind==='walkway'&&stroke?.a==='act')gaze.set(x+1.5,y+1.02,z)
  limited.lookAt(gaze)
  targets.forEach((g,i)=>{
   const q=motion(p,i,t),phase=(t-1)/(p.arrivals[i]-1),lane=-.2-1.65*i
   g.position.fromArray(targetBase(p,i,t));g.rotation.set(0,0,0)
   if(kind==='parcel'){
    const storing=stroke?.a.startsWith('store')||state.stored!=null
    gate.rotation.y=storing?-1.14:0;selector.rotation.z=storing?.55:-.40
   }
   switch(kind){
   case 'tracer':if(mixed)g.position.set(0,0,0);break
   case 'transfer':{
    const boat=barge(p,t,i===1);g.position.set(boat.x,-.31,boat.z);g.rotation.y=boat.yaw;break}
   case 'crop':g.traverse(m=>{if(!m.userData.ripe)return
    const growth=.5+.5*Math.tanh((phase-.60)*1.27)
    m.visible=!loads[i];m.material.color.setHSL(.36-.355*growth,.82,.31+.20*growth)
    m.scale.set(.14+.16*growth,.16+.15*growth,.14+.16*growth);m.position.y=.85-.17*growth
   });break
   case 'carousel':{
    g.rotation.y=q*3.20+i*1.06
    const pole=g.children.find(o=>o.userData.suspension),length=Math.max(.2,2.48-g.position.y-.35)
    pole.scale.y=length;pole.position.y=.35+length/2;break}
   case 'lift':g.userData.crank.rotation.z=(phase-1)*.48*Math.PI;break
   case 'bottle':g.rotation.y=-q;break
   case 'curtain':{
    if(!p.l2){g.scale.x=.68+.44*Math.abs(q);break}
    const {outer,inner}=windowEdges(p,i,t),centre=sign(i)*1.45
    g.scale.x=(1.04-outer)/.76
    g.position.set(centre-(1.04+outer)/2,.14,-.20)
    innerCurtains[i].scale.x=(1.04-inner)/.58
    innerCurtains[i].position.set(centre+(1.04+inner)/2,.14,-.42)
    break
   }
   case 'domino':{
    g.position.set(0,0,0)
    const stopped=state.outcome==='success'&&i===(state.route??0)
    // Both waves leave the same physical fork at the same instant.
    const fork=1+.36*(p.arrivals[0]-1)
    const front=t<=fork?2+4*(t-1)/(fork-1):6+4*(t-fork)/(p.arrivals[i]-fork)
    g.children.forEach((hinge,j)=>hinge.rotation.z=stopped&&j>=10?0:-1.35*Math.min(1,Math.max(0,front-j)))
    break}
   }
   const objectIsTarget=['parcel','crate','bottle'].includes(kind)
   const separate=['rack','curtain','carousel','crop','transfer','tracer'].includes(kind)
   props[i].visible=separate&&(kind!=='transfer'||p.l2||i===0)
   // A sampled aliquot appears in its cup when the sampler enters the flow.
   if(kind==='tracer'){props[i].visible=p.l2||i===0;props[i].children[1].visible=!!loads[i]}
   if(objectIsTarget&&loads[i])g.position.fromArray(loads[i])
   if(separate)props[i].position.fromArray(loads[i]??source(p,i,t))
   if(kind==='tracer'&&!loads[i]){
    if(mixed){props[i].position.fromArray(cupRack(i));return}
    const holder=[i?2.64:.58,.79,.44]
    props[i].position.fromArray(stroke?.a==='act'&&i===stroke.i?hand:holder)
   }
   if(kind==='crop')g.scale.y=loads[i]?.70:1

  })
  manifold?.sync(f)
 }
 function render(eye,masked=[],signal=false){const groups=signal?signalMeshes:originals;body.visible=eye==='full';for(const i of masked)for(const [o] of groups[i])o.material=mask
  renderer.render(scene,eye==='full'?full:limited)
  for(const i of masked)for(const [o,m] of groups[i])o.material=m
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
 return {sync,render,wheelContact,inspectRay:inspectRays?(eye,i)=>inspectRays(eye==='limited'?limited:full,i):undefined,dispose(){manifold?.dispose();stage.traverse(o=>{if(o.isMesh&&o.geometry.userData?.merged)o.geometry.dispose()});mask.dispose()}}
}
export function device(){const r=new T.WebGLRenderer({antialias:true,preserveDrawingBuffer:true});r.setSize(512,320,false);r.shadowMap.enabled=true;r.shadowMap.type=T.PCFSoftShadowMap;r.shadowMap.autoUpdate=false;r.shadowMap.needsUpdate=true;return r}
