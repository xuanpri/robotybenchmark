import {T,group,box,cyl,bar,oval,ring,bench,plate,robot,lighting,bake,mat,mesh} from '../../assets/kit'
import {floor,wall} from '../../assets/sets'
import {lens,gpu,v} from '../../src/gate-camera'

export function kitchen(level){
 const scene=new T.Scene(),staticSet=group(scene),renderer=gpu(512,320)
 lighting(scene);floor(staticSet,'oak',11,8.5);box(staticSet,'wood',0,-.041,0,10.99,.060,8.49);wall(staticSet,'porcelain',3.4)
 // Backsplash, copper utensil rail and storage shelves.
 for(let i=0;i<15;i++)for(let j=0;j<3;j++)box(staticSet,j%2?'milk':'porcelain',-4.55+i*.65,1.30+j*.29,-3.78,.64,.28,.05)
 bench(staticSet,0,-2.9,8,'teal',1.06)
 for(const x of [-2.9,2.9]){
  box(staticSet,'oak',x,2.45,-3.54,1.85,.10,.5)
  for(let j=0;j<5;j++){cyl(staticSet,j%2?'milk':'glass',x-.68+j*.33,2.69,-3.51,.115,.34);cyl(staticSet,'brass',x-.68+j*.33,2.88,-3.51,.121,.05)}
 }
 bar(staticSet,'brass',[-1.1,2.55,-3.66],[1.1,2.55,-3.66],.04)
 for(let j=0;j<5;j++){const x=-.75+.37*j;bar(staticSet,'steel',[x,2.54,-3.63],[x,2.10,-3.55],.025);oval(staticSet,'steel',x,2.05,-3.55,.085,.12,.04)}
 plate(staticSet,'SERVICE KITCHEN','SAUCE SECTION    /    04',0,3.03,-3.75,2.45)
 bench(staticSet,0,.1,4.15,'teal',1.04)
 for(const x of [-.97,.97]){
  cyl(staticSet,'iron',x,1.15,.15,.60,.10);ring(staticSet,'orange',x,1.21,.15,.40,.025).rotation.x=Math.PI/2
  bench(staticSet,Math.sign(x)*2.04,1.45,1.28,'steel',1.12)
  for(let n=0;n<9;n++)box(staticSet,'iron',Math.sign(x)*2.04-.47+n*.118,1.234,1.45,.047,.032,.86)
  for(const dx of [-.41,.41])bar(staticSet,'steel',[Math.sign(x)*2.04+dx,1.20,1.45],[Math.sign(x)*2.04+dx,1.20,2.80],.037)
  bench(staticSet,Math.sign(x)*2.04,2.8,1.29,'oak',1.10);cyl(staticSet,'porcelain',Math.sign(x)*2.04,1.217,2.8,.54,.066)
 }
 // Walk-in pantry and a tiled return at the service hatch.
 for(let j=0;j<2;j++){box(staticSet,'steel',-4.16,1.25+j*.70,-2.18,1.26,1.02,.94,.05);bar(staticSet,'iron',[-3.70,.94+j*.70,-1.66],[-3.70,1.51+j*.70,-1.66],.035)}
 box(staticSet,'teal',-4.16,.44,-2.18,1.29,.88,.97)
 bench(staticSet,3.95,2.82,1.47,'wood',1.02)
 for(let j=0;j<6;j++)cyl(staticSet,'porcelain',3.95,1.14+.035*j,2.82,.30,.033)
 const floorSurfaces=[];staticSet.updateWorldMatrix(true,true)
 staticSet.traverse(o=>{if(o.isMesh){const copy=new T.Mesh(o.geometry,o.material);copy.matrixAutoUpdate=false;copy.matrixWorld.copy(o.matrixWorld);floorSurfaces.push(copy)}})
 bake(staticSet)
 const actor=robot(scene,0,0,1)
 bar(actor,'steel',[0,1.13,0],[0,1.87,0],.036);box(actor,'teal',0,1.92,0,.20,.13,.16,.02)
 const arm=bar(scene,'steel',[0,0,0],[0,1,0],.068),grip=box(scene,'orange',0,0,0,.24,.12,.15)
 const carriage=group(scene)
 if(level===2){box(carriage,'steel',0,1.15,0,4.63,.09,.45)
  for(const x of [-2.04,2.04])cyl(carriage,'oak',x,1.21,0,.56,.05)}
 const pots=[-1,1].map(side=>{
  const pot=group(scene),liquid=group(pot),sauce=new T.MeshStandardMaterial({roughness:.54})
  // Open-walled saucepan: retain a visible surface from both real optical heads.
  mesh(pot,new T.CylinderGeometry(.48,.42,.29,40,1,true),mat('steel'),0,.14,0)
  ring(pot,'steel',0,.29,0,.48,.026).rotation.x=Math.PI/2
  bar(pot,'iron',[0,.22,.42],[0,.27,.83],.055)
  cyl(liquid,sauce,0,.276,0,.453,.026)
  const curds=[],foam=new T.MeshStandardMaterial({roughness:.77})
  for(let i=0;i<7;i++){
   const angle=i*2.4
   curds.push(oval(liquid,foam,.34*Math.cos(angle),.294,.34*Math.sin(angle),.097,.03,.075))
  }
  return {pot,liquid,sauce,foam,curds}
 })
 scene.traverse(o=>{if(o.isDirectionalLight)o.shadow.mapSize.set(512,512)})
 for(const o of [actor,...pots.map(p=>p.pot)])o.traverse(n=>n.castShadow=false)
 renderer.shadowMap.autoUpdate=false;renderer.shadowMap.needsUpdate=true
 const full=lens(v(3.65,6.35,5.25),v(0,1,.68),45),limited=lens(v(0,1,0),v(0,0,0),83)
 for(const cam of [full,limited]){cam.aspect=512/320;cam.updateProjectionMatrix()}
 const mask=new T.MeshBasicMaterial({color:0xff00ff})
 function sync(s){
  carriage.position.z=1.45+1.35*s.service;actor.position.fromArray(s.actor);actor.position.y-=.005;actor.rotation.y=Math.PI*(1-s.turn)
  limited.position.copy(actor.position);limited.position.y+=1.92
  limited.lookAt(s.hand?v(...s.hand):v(0,1.40,.15))
  const start=v(s.actor[0],.85,s.actor[2]),end=s.hand?v(...s.hand):start.clone().add(v(.22,.06,.24))
  arm.position.copy(start).lerp(end,.5);arm.scale.y=start.distanceTo(end)
  arm.quaternion.setFromUnitVectors(v(0,1,0),end.clone().sub(start).normalize());grip.position.copy(end)
  s.pots.forEach(({x,y,z,q},i)=>{
   const p=pots[i];p.pot.position.set(x,y,z)
   const f=Math.min(1,Math.max(0,(q-2)/9))
   p.sauce.color.setHSL(.115-.070*f,.48+.37*f,.87-.62*f);p.sauce.roughness=.22+.72*f
   p.foam.color.setHSL(.10-.075*f,.56,.70-.58*f)
   p.liquid.rotation.y=q*.45
   p.curds.forEach((m,j)=>{m.scale.y=.012+.025*f;m.scale.x=.024+.104*f;m.scale.z=.018+.075*f;m.rotation.y=j*2.40})
  })
 }
 function render(mode,masked=[]){
  if(!['full','limited'].includes(mode))throw RangeError(mode)
  actor.visible=mode==='full'
  for(const i of masked)pots[i].liquid.traverse(o=>{if(o.isMesh)o.material=mask})
  try{renderer.render(scene,mode==='full'?full:limited);return renderer.domElement}
  finally{for(const i of masked)pots[i].liquid.traverse(o=>{if(o.isMesh)o.material=pots[i].curds.includes(o)?pots[i].foam:pots[i].sauce})}
 }
 function wheelContact(s){const ray=new T.Raycaster();return [-.30,.30].map(dx=>{
  const offset=v(dx,0,0).applyAxisAngle(v(0,1,0),actor.rotation.y);ray.set(v(s.actor[0]+offset.x,.07,s.actor[2]+offset.z),v(0,-1,0));ray.far=1.5
  const hit=ray.intersectObjects(floorSurfaces,false)[0];return hit?-hit.point.y:null})}
 return {sync,render,wheelContact,dispose(){renderer.dispose();renderer.forceContextLoss()}}
}
export function imageOf(scene,mode,masked=[]){
 const canvas=document.createElement('canvas');canvas.width=512;canvas.height=320
 const ctx=canvas.getContext('2d',{willReadFrequently:true});ctx.drawImage(scene.render(mode,masked),0,0)
 return ctx.getImageData(0,0,512,320)
}
// Only this capability is given to the policy; the renderer and journal remain private.
export function visualAgent(e,s,mode){
 const observe=()=>{s.sync(e.sample());return imageOf(s,mode)}
 return {observe,actions:()=>e.legal().slice(),execute(id){const r=e.step(id);return {image:observe(),accepted:r.accepted,elapsed:r.endTick-r.startTick,outcome:r.packet.outcome}}}
}
