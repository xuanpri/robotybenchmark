import {T,group,box,cyl,bar,oval,ring,bench,plate,robot,lighting,bake,mat,mesh} from '../../assets/kit'
import {floor,wall} from '../../assets/sets'
import {lens,gpu,v} from '../../src/gate-camera'

export function kitchen(level){
 const scene=new T.Scene(),staticSet=group(scene),renderer=gpu(512,320)
 lighting(scene);floor(staticSet,'oak',10,7);wall(staticSet,'porcelain',3.4)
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
 for(const x of [-1.15,1.15]){
  cyl(staticSet,'iron',x,1.15,.15,.60,.10);ring(staticSet,'orange',x,1.21,.15,.40,.025).rotation.x=Math.PI/2
  for(const z of [1.7,2.1])cyl(staticSet,level===1?'porcelain':'steel',x,1.15,z,.53,.055)
  box(staticSet,'steel',x,1.1,1.89,1.25,.09,.9)
  for(const dx of [-.51,.51])bar(staticSet,'iron',[x+dx,0,1.93],[x+dx,1.1,1.93],.045)
 }
 // The agent turns at the pass. This side contains static serving equipment only.
 bench(staticSet,0,3.28,4.6,'wood',.95)
 for(const x of [-1.6,1.6])for(let j=0;j<5;j++)cyl(staticSet,'porcelain',x,1.02+j*.035,3.3,.30,.028)
 box(staticSet,'linen',.3,1.035,3.27,.8,.045,.4)
 for(let j=0;j<3;j++)bar(staticSet,'steel',[-.63+j*.10,1.07,3.1],[-.63+j*.10,1.07,3.45],.018)
 bake(staticSet)
 const actor=robot(scene,0,0,1)
 bar(actor,'steel',[0,1.13,0],[0,1.87,0],.036);box(actor,'teal',0,1.92,0,.20,.13,.16,.02)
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
   curds.push(oval(liquid,foam,.27*Math.cos(angle),.29,.27*Math.sin(angle),.097,.03,.075))
  }
  return {pot,liquid,sauce,foam,curds}
 })
 scene.traverse(o=>{if(o.isDirectionalLight)o.shadow.mapSize.set(512,512)})
 for(const o of [actor,...pots.map(p=>p.pot)])o.traverse(n=>n.castShadow=false)
 renderer.shadowMap.autoUpdate=false;renderer.shadowMap.needsUpdate=true
 const full=lens(v(3.4,6.1,6.8),v(0,1,.65),49),limited=lens(v(0,1,0),v(0,0,0),83)
 for(const cam of [full,limited]){cam.aspect=512/320;cam.updateProjectionMatrix()}
 const mask=new T.MeshBasicMaterial({color:0xff00ff})
 function sync(s){
  actor.position.fromArray(s.actor);actor.rotation.y=Math.PI*(1-s.turn)
  limited.position.copy(actor.position);limited.position.y+=1.92
  const yaw=Math.PI*(1-s.turn)
  limited.lookAt(limited.position.clone().add(v(Math.sin(yaw),-.32,Math.cos(yaw))))
  s.pots.forEach(({x,y,z,q},i)=>{
   const p=pots[i];p.pot.position.set(x,y,z)
   const f=Math.min(1,Math.max(0,q/22))
   p.sauce.color.setHSL(.133-.118*f,.76,.72-.53*f)
   p.foam.color.setHSL(.105-.065*f,.64,.42-.22*f)
   p.liquid.rotation.y=q*.45
   p.curds.forEach(m=>{m.scale.y=.015+.16*f;m.scale.x=.063+.10*f})
  })
 }
 function render(mode,masked=[]){
  if(!['full','limited'].includes(mode))throw RangeError(mode)
  actor.visible=mode==='full'
  for(const i of masked)pots[i].liquid.traverse(o=>{if(o.isMesh)o.material=mask})
  try{renderer.render(scene,mode==='full'?full:limited);return renderer.domElement}
  finally{for(const i of masked)pots[i].liquid.traverse(o=>{if(o.isMesh)o.material=pots[i].curds.includes(o)?pots[i].foam:pots[i].sauce})}
 }
 return {sync,render,dispose(){renderer.dispose();renderer.forceContextLoss()}}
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
