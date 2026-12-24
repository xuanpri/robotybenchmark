import {refineScene,smokePuffs} from './revisions'
import {T,group,box,bar,cyl,oval,plate,robot,lighting,bake} from '../assets/kit'
import {oven,conveyor,dock} from '../assets/sets'
import {otherSets} from '../assets/annex'
import {gpu,lens,v} from '../src/gate-camera'

const builders={oven,conveyor,dock,...otherSets}
function dress(p,id,level){
 if(id==='train'){
  box(p,'concrete',1.23,.28,-2.51,5.95,.56,1.38)
  box(p,'orange',1.23,.58,-1.82,5.93,.035,.09)
  for(const z of [2.09,-2.35])for(let j=0;j<12;j++)box(p,'steel',3.46+.107*j,.58+.202*j,z,.12,.12,.95)
  box(p,'steel',4.66,2.82,-.12,.96,.16,5.23)
  for(const x of [4.22,5.1])bar(p,'teal',[x,3.65,-2.58],[x,3.65,2.38],.055)
  for(const [x,z,n] of [[.16,2.74,'1'],[2.39,-3.02,'2']]){
   cyl(p,'steel',x,1.52,z,.045,2);plate(p,'PLATFORM  '+n,'NORTH QUAY',x,2.42,z,1.37)
  }
 }
 if(id==='conveyor'){
  for(const x of [-1.35,-.08]){box(p,'iron',x,.42,2.19,.12,.84,.13);box(p,'teal',x,.83,2.19,.56,.11,.38,.035);bar(p,'brass',[x,.88,2.2],[x+.12,1.01,2.17],.04)}
 }
 if(id==='rotary'){
  box(p,'teal',-2.38,.55,2.86,.88,1.1,.58,.05)
  for(const x of [-2.58,-2.23]){cyl(p,'steel',x,1.12,2.86,.12,.09);cyl(p,'orange',x,1.18,2.86,.071,.06)}
 }
 if(id==='green'){
  bar(p,'brass',[-.36,.60,3.75],[2.63,.60,3.75],.10)
  for(const x of [.2,2.05]){cyl(p,'teal',x,.34,3.75,.10,.67);bar(p,'brass',[x,.60,3.75],[x,.83,3.75],.07);box(p,'orange',x,.86,3.75,.38,.05,.08)}
 }
 if(id==='wheel'){box(p,'wood',-3.44,.72,2.99,.44,1.44,.88,.035);plate(p,'ADMISSION','RIVERSIDE',-3.43,1.15,3.45,.77)}
 if(id==='ball'){box(p,'steel',4.82,.44,2.67,1.20,.88,.62,.055);box(p,'teal',4.82,.93,2.67,1.22,.1,.65,.035);for(const x of [4.48,4.72,4.98,5.21])cyl(p,'brass',x,1.08,2.67,.068,.23)}
}
export function sensors(e,width,height,panorama,extraDress){
 const rend=gpu(width,height),scene=new T.Scene();lighting(scene)
 const fixed=group(scene),moving=group(scene),id=e.id,r=e.r
 box(fixed,'#c7d1c6',0,-.69,0,200,.2,200)
 const update=builders[id](fixed,moving,e.level,e.w)
 // Move the coffee table back to the sofa, leaving the marked carrying lanes free.
 if(id==='clean'){const table=fixed.children.find(o=>o.isGroup&&o.position.x===.57&&o.position.z===.49);if(!table)throw Error('Missing coffee table');table.position.z=-1.04}
 const revise=refineScene(e,fixed,moving)
 const plumes=[]
 if(id==='fire'){
  const grid=e.w.fire.layout
  for(const label of ['EXIT_A','EXIT_B']){
   const z=grid.findIndex(row=>row.includes(label)),x=grid[z].indexOf(label)
   const plume=group(moving,(x-(grid[0].length-1)/2)*10.5/grid[0].length,.2,(z-(grid.length-1)/2)*6.35/grid.length)
   smokePuffs(plume)
   plumes.push(plume)
  }
 }
 dress(fixed,id,e.level);extraDress?.(fixed)
 // Removable equipment lids have a separate static batch in the inspection edition.
 // The Limited eye still renders the complete enclosure.
 const cover=group(scene)
 // Match named fixtures in the frozen scene builders by their assembly coordinates.
 const lids=id==='conveyor'?[[.87,2.49,.22],...[-.03,.34,.71,1.08,1.45,1.82].map(x=>[x,2.60,.21])]:id==='ball'?[[.16,1.98,-.2]]:[]
 function takeFixture(parent,xyz){
  const matches=fixed.children.filter(o=>o.position.distanceToSquared(v(...xyz))<1e-12)
  if(matches.length!==1)throw Error('Inspection fixture missing or ambiguous: '+id+' '+xyz)
  parent.add(matches[0])
 }
 for(const xyz of lids)takeFixture(cover,xyz)
 const exits=id==='fire'?['EXIT_A','EXIT_B'].map(name=>{
  const g=group(scene)
  const grid=e.w.fire.layout,row=grid.findIndex(line=>line.includes(name)),col=grid[row].indexOf(name)
  const dx=10.5/grid[0].length,x=(col-(grid[0].length-1)/2)*dx,z=(row-(grid.length-1)/2)*6.35/grid.length
  for(const xyz of [[x-dx*.43,.78,z],[x+dx*.43,.78,z],[x,1.57,z],[x,1.59,z+.105]])takeFixture(g,xyz)
  bake(g);return g
 }):[]
 bake(fixed);bake(cover)
 cover.traverse(o=>o.layers.set(2))

 // Static fixtures cast the shared baked shadow map. Moving parts retain directional shading.
 scene.traverse(o=>{if(o.isDirectionalLight&&o.castShadow)o.shadow.mapSize.set(1024,1024)})
 rend.shadowMap.autoUpdate=false;rend.shadowMap.needsUpdate=true
 moving.traverse(o=>{o.castShadow=false})
 const body=robot(scene,0,0,1);body.traverse(o=>{o.castShadow=false})
 const opticalMast=id==='rotary'&&extraDress?group(body):null
 if(opticalMast){
  cyl(opticalMast,'steel',0,.32,0,.042,.64)
  box(opticalMast,'porcelain',0,.65,0,.22,.18,.17,.034)
  box(opticalMast,'ink',0,.65,.088,.14,.10,.022,.014)
 }
 const targets=[]
 moving.traverse(o=>{if(o.userData.evidence)targets.push(o)})
 // Count the cue that carries phase, rather than the entire turning disk.
 if(id==='rotary'){
  const marks=[v(1.32,.27,0),v(.19,.12,0)]
  targets.forEach((assembly,i)=>{
   const marker=assembly.children.find(part=>part.position.distanceToSquared(marks[i])<1e-12)
   if(!marker)throw Error('Missing rotary phase marker')
   targets[i]=marker
  })
 }
 if(id==='fire')targets.push(...moving.children)
 const cart=id==='ball'?moving.children.at(-1):id==='clean'?moving.children.find(o=>o.position.x===-2.71):null
 if(id==='clean'){
  // Handle on the operator side of the trolley, clear of the cleaning lane.
  for(const x of [-.32,.32])bar(cart,'steel',[x,.28,.27],[x,.79,.34],.031)
  bar(cart,'teal',[-.32,.79,.34],[.32,.79,.34],.039)
 }
 const full=lens(v(...panorama.eye),v(...panorama.at),panorama.fov)
 const limited=lens(v(0,1,1),v(0,1,0),id==='fire'?99:75)
 const eyes={full,limited}
 for(const c of Object.values(eyes)){c.aspect=width/height;c.updateProjectionMatrix()}
 limited.layers.enable(2)
 scene.traverse(o=>{if(o.isDirectionalLight)o.shadow.camera.layers.enable(2)})
 const panels=Object.fromEntries(Object.keys(eyes).map(key=>{const c=document.createElement('canvas');c.width=width;c.height=height;return [key,c]}))
 const orange=new T.MeshBasicMaterial({color:0xff00ff}),orig=new Map()
 for(const root of [...targets,...exits])root.traverse(o=>{if(o.isMesh)orig.set(o,o.material)})
 const masks=new Map()
 for(const [object,material] of orig)if(object.userData.puff){
  const mask=material.clone();mask.color.set(0xff00ff);masks.set(object,mask)
 }
 const maskMesh=o=>{
  if(!o.isMesh)return
  const mask=masks.get(o)
  if(mask)mask.map=o.material.map
  o.material=mask??orange
 }
 const trays=id==='oven'?[0,1].map(i=>{
  const tray=group(scene,i?-.29:-1.23,.657,-.09)
  box(tray,'steel',0,0,0,.898,.04,.95,.015)
  box(tray,'iron',0,.027,.46,.90,.082,.043)
  bar(tray,'brass',[-.25,.047,.532],[.25,.047,.532],.028)
  for(const x of [-.25,.25])bar(tray,'iron',[x,.047,.46],[x,.047,.532],.024)
  tray.traverse(o=>o.castShadow=false)
  return tray
 }):[]
 let last=null
 function sync(s){
  last=s;const b=s.body,active=s.action?.startsWith('execute')
  update({...s.dynamics,engaged:active,progress:active?s.progress:0,choice:b.branch??0},s.tick)
  plumes.forEach((o,i)=>{const q=s.dynamics.smoke[i]/700;o.scale.set(Math.sqrt(q)*1.65,q*3.2,Math.sqrt(q)*1.65)})
  if(id==='dock'){const float=moving.children[0];float.rotation.z=0;float.rotation.x=-Math.asin(.52*(s.dynamics.tilt??0)/.435)}
  if(cart){
   if(id==='clean'){
    cart.position.fromArray(b.cart)
    if(e.level===2)moving.children[1].position.z=1.18
   }else cart.position.z=b.cup
  }
  if(id==='oven'){const loaves=moving.children[0];for(const o of loaves.children){
   o.userData.rest??=[o.position.y,o.position.z]
   const lift=active&&Number(o.position.x>0)===(b.branch??0)?Math.max(0,(s.progress-.75)*4):0
   const i=Number(o.position.x>0)
   trays[i].position.set(i?-.29:-1.23,.657+.12*lift,-.09+.64*lift)
   o.position.y=o.userData.rest[0]+(.045+.12*lift)/loaves.scale.y;o.position.z=o.userData.rest[1]+.64*lift
  }}
  body.position.fromArray(b.p);body.rotation.y=b.angles[0]
  revise(s,body)
  limited.position.copy(body.position);limited.position.y+=1.03
  const [yaw,pitch]=b.angles;limited.lookAt(limited.position.clone().add(v(Math.sin(yaw)*Math.cos(pitch),Math.sin(pitch),Math.cos(yaw)*Math.cos(pitch))))
  if(id==='oven'){
   const u=s.action==='prepare'?s.progress:b.phase==='observe'?0:active?1-s.progress:1
   const target=limited.position.clone().add(v(Math.sin(yaw)*Math.cos(pitch),Math.sin(pitch),Math.cos(yaw)*Math.cos(pitch)))
   limited.lookAt(target.lerp(v(b.p[0]+1.65,1.13,b.p[2]-.18),u))
  }
  if(id==='train'&&e.level===2&&b.phase==='observe'){
   const u=s.action==='prepare'?1-s.progress:1
   const focal=limited.position.clone().add(v(Math.sin(yaw),Math.sin(pitch),Math.cos(yaw)))
   limited.lookAt(focal.lerp(v(-3.23,1.46,-.40),u))
  }
  if(id==='green'&&b.phase==='observe'){
   const weight=s.action==='prepare'?1-s.progress:1
   limited.position.y+=.35*weight
   const centre=limited.position.clone().add(v(Math.sin(yaw),Math.sin(pitch),Math.cos(yaw)))
   limited.lookAt(centre.lerp(v(e.level===2?.84:.20,1.4,2.52),weight))
  }
  if(id==='train'&&active){
   const focus=limited.position.clone().add(v(Math.sin(yaw),-.24,Math.cos(yaw)))
   limited.lookAt(focus.lerp(v(b.p[0]+1.35,1.32,-.85),s.progress))
  }
  if(id==='clean'){
   const focus=s.action==='prepare'?s.progress:b.phase==='observe'?0:active?1-s.progress:1
   limited.fov=75-29*focus;limited.updateProjectionMatrix()
  }
  if(id==='clean'&&b.phase!=='observe'&&!active){
   // While lining up the cart the camera stays on its handle, including waits.
   limited.lookAt(v(b.p[0],.51,b.p[2]-.035))
  }
  if(id==='conveyor'&&b.phase!=='observe'&&!active)limited.lookAt(v(b.p[0],.99,2.22))
  if(opticalMast){
   const extension=b.phase==='observe'?(s.action==='prepare'?1-s.progress:1):0
   opticalMast.visible=extension>.01;opticalMast.position.y=1.03
   opticalMast.scale.y=extension
   const gaze=limited.position.clone().add(v(Math.sin(yaw)*Math.cos(pitch),Math.sin(pitch),Math.cos(yaw)*Math.cos(pitch)))
   limited.position.y+=.65*extension
   if(s.action==='prepare')gaze.set(...e.r.blind)
   gaze.lerp(v(e.level===2?.91:.46,1.30,.17),extension**3)
   limited.lookAt(gaze)
  }
 }
 function render(mode){
  if(!last||!eyes[mode])throw Error('Unbound sensor')
  const cam=eyes[mode],canvas=panels[mode],ctx=canvas.getContext('2d',{willReadFrequently:true})
  // Camera is at the robot's optical centre; exclude its own shell from its optical layer.
  if(id==='fire')for(const cell of moving.children)if(cell.scale.x>0)for(const puff of cell.children)puff.quaternion.copy(cam.quaternion)
  body.visible=mode!=='limited';rend.render(scene,cam);ctx.drawImage(rend.domElement,0,0)
  body.visible=true;return canvas
 }
 function pair(s){sync(s);return [render('full'),render('limited')]}
 function evidence(mode,normalCanvas=null,groupIndex=null,threshold=0){const normal=(normalCanvas??render(mode)).getContext('2d').getImageData(0,0,width,height).data
  if(groupIndex===null){for(const node of targets)node.traverse(maskMesh)}
  else for(const node of evidenceGroups[groupIndex])node.traverse(maskMesh)
  try{const masked=render(mode).getContext('2d').getImageData(0,0,width,height).data
   let count=0;for(let i=0;i<normal.length;i+=4)if(Math.max(Math.abs(normal[i]-masked[i]),Math.abs(normal[i+1]-masked[i+1]),Math.abs(normal[i+2]-masked[i+2]))>threshold)count++
   return count
  }finally{for(const [o,m] of orig)o.material=m}
 }
 const evidenceGroups=id==='fire'?[targets.filter(o=>!plumes.includes(o)),...plumes.map(o=>[o])]:targets.map(o=>[o])
 const targetCount=evidenceGroups.length
 evidenceGroups.push(...exits.map(o=>[o]))
 return {sync,render,pair,evidence,targetCount,dispose(){fixed.traverse(o=>{if(o.isMesh)o.geometry.dispose()});rend.dispose();rend.forceContextLoss()}}
}
