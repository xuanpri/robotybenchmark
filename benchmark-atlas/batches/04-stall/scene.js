import {T,group,box,cyl,bar,oval,ring,bench,plate,robot,lighting,bake,mat,mesh} from '../../assets/kit'
import {counterStall} from './stall'
import {floor,wall} from '../../assets/sets'
import {revised} from '../../style-review/layout/refit'
import {lens,gpu,v} from '../../src/gate-camera'

export function kitchen(level){
 const scene=new T.Scene(),staticSet=group(scene),renderer=gpu(512,320)
 lighting(scene);floor(staticSet,'oak',11,8.5);box(staticSet,'wood',0,-.041,0,10.99,.060,8.49);wall(staticSet,'porcelain',3.4)
 counterStall(staticSet)
 for(const x of [-.97,.97]){
  cyl(staticSet,'iron',x,1.15,.15,.60,.10);ring(staticSet,'orange',x,1.21,.15,.40,.025).rotation.x=Math.PI/2
  bench(staticSet,Math.sign(x)*2.04,1.45,1.28,'steel',1.12)
  for(let n=0;n<9;n++)box(staticSet,'iron',Math.sign(x)*2.04-.47+n*.118,1.234,1.45,.047,.032,.86)
  for(const dx of [-.41,.41])bar(staticSet,'steel',[Math.sign(x)*2.04+dx,1.20,1.45],[Math.sign(x)*2.04+dx,1.20,2.80],.037)
  if(revised('04')){
   box(staticSet,'teal',Math.sign(x)*2.04,1.006,3.244,1.31,.15,.065,.015)
   box(staticSet,'brass',Math.sign(x)*2.04,1.085,3.25,1.31,.025,.068)
  }
  bench(staticSet,Math.sign(x)*2.04,2.8,1.29,'oak',1.10);cyl(staticSet,'porcelain',Math.sign(x)*2.04,1.217,2.8,.54,.066)
 }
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
  // Rolled sheet splash collar follows the pan. The cook sees the open face
  // from the prep side; the grip and rivets face the service aisle.
  const height=.41,radius=.475,arc=1.39*Math.PI,start=-2.43
  const collar=mat('brass').clone();collar.side=T.DoubleSide
  mesh(pot,new T.CylinderGeometry(radius,radius,height,24,1,true,start,arc),collar,0,.29+height/2,0)
  for(let n=0;n<24;n++){
   const a=start+arc*n/24,b=start+arc*(n+1)/24
   bar(pot,'iron',[radius*Math.sin(a),.29+height,radius*Math.cos(a)],[radius*Math.sin(b),.29+height,radius*Math.cos(b)],.018)
  }
  for(const angle of [-1.35,-.48,.48,1.35]){
   const stud=oval(pot,'brass',.48*Math.sin(angle),.355,.48*Math.cos(angle),.023,.023,.023)
  }
  for(const dx of [-.12,.12]){
   const pin=cyl(pot,'brass',dx,.26,.46,.038,.032,.038,10);pin.rotation.x=Math.PI/2
  }
  box(pot,'steel',0,.235,.48,.28,.115,.14,.025)
  box(pot,'wood',0,.267,.735,.145,.11,.29,.042)
  bar(pot,'iron',[0,.22,.42],[0,.27,.83],.055)
  cyl(liquid,sauce,0,.276,0,.453,.026)
  const curds=[],foam=new T.MeshStandardMaterial({roughness:.77})
  for(let i=0;i<17;i++){
   const angle=i*2.4
   const radius=.14+.24*((i*7)%17)/16
   curds.push(oval(liquid,foam,radius*Math.cos(angle),.294,radius*Math.sin(angle),.097,.03,.075))
  }
  return {pot,liquid,sauce,foam,curds}
 })
 scene.traverse(o=>{if(o.isDirectionalLight)o.shadow.mapSize.set(512,512)})
 for(const o of [actor,...pots.map(p=>p.pot)])o.traverse(n=>n.castShadow=false)
 renderer.shadowMap.autoUpdate=false;renderer.shadowMap.needsUpdate=true
 const full=lens(v(3.65,6.35,5.25),v(0,1,.68),revised('04')?52:45),limited=lens(v(0,1,0),v(0,0,0),83)
 for(const cam of [full,limited]){cam.aspect=512/320;cam.updateProjectionMatrix()}
 const mask=new T.MeshBasicMaterial({color:0xff00ff})
 function sync(s){
  carriage.position.z=1.45+1.35*s.service;actor.position.fromArray(s.actor);actor.position.y-=.005;actor.rotation.y=Math.PI*(1-s.turn)
  limited.position.copy(actor.position);limited.position.y+=1.92
  const focus=s.hand?v(...s.hand):v(0,1.40,.15)
  if(s.service>0)focus.lerp(v(1.63,1.55,2.8),s.service)
  else if(s.hand&&Math.abs(s.hand[0])>1.52)focus.lerp(v(s.hand[0],1.57,s.hand[2]-.70),.82)
  limited.lookAt(focus)
  const start=v(s.actor[0],.85,s.actor[2]),end=s.hand?v(...s.hand):start.clone().add(v(.22,.06,.24))
  arm.position.copy(start).lerp(end,.5);arm.scale.y=start.distanceTo(end)
  arm.quaternion.setFromUnitVectors(v(0,1,0),end.clone().sub(start).normalize());grip.position.copy(end)
  s.pots.forEach(({x,y,z,q},i)=>{
   const p=pots[i];p.pot.position.set(x,y,z)
   const f=Math.min(1,Math.max(0,(q-2)/9))
   p.sauce.color.setHSL(.115-.070*f,.48+.37*f,.87-.62*f);p.sauce.roughness=.22+.72*f
   p.foam.color.setHSL(.10-.075*f,.56,.70-.58*f)
   p.liquid.rotation.y=q*.45
   p.curds.forEach((m,j)=>{m.scale.y=.012+.025*f;m.scale.x=.015+.062*f;m.scale.z=.012+.045*f;m.rotation.y=j*2.40})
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
