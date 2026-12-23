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
export function sensors(e,width=512,height=320){
 const rend=gpu(width,height),scene=new T.Scene();lighting(scene)
 const fixed=group(scene),moving=group(scene),id=e.id,r=e.r
 box(fixed,'#c7d1c6',0,-.69,0,200,.2,200)
 const update=builders[id](fixed,moving,e.level,e.w)
 // Move the coffee table back to the sofa, leaving the marked carrying lanes free.
 if(id==='clean'){const table=fixed.children.find(o=>o.isGroup&&o.position.x===.57&&o.position.z===.49);if(!table)throw Error('Missing coffee table');table.position.z=-1.04}
 const plumes=[]
 if(id==='fire'){
  const grid=e.w.fire.layout
  for(const label of ['EXIT_A','EXIT_B']){
   const z=grid.findIndex(row=>row.includes(label)),x=grid[z].indexOf(label)
   const plume=group(moving,(x-(grid[0].length-1)/2)*10.5/grid[0].length,.2,(z-(grid.length-1)/2)*6.35/grid.length)
   for(let j=0;j<4;j++)oval(plume,'iron',.105*Math.sin(2*j),.29+j*.28,0,.19+j*.076,.29,.17+j*.04)
   plumes.push(plume)
  }
 }
 dress(fixed,id,e.level);bake(fixed)
 // Static fixtures cast the shared baked shadow map. Moving parts retain directional shading.
 scene.traverse(o=>{if(o.isDirectionalLight&&o.castShadow)o.shadow.mapSize.set(1024,1024)})
 rend.shadowMap.autoUpdate=false;rend.shadowMap.needsUpdate=true
 moving.traverse(o=>{o.castShadow=false})
 const body=robot(scene,0,0,1);body.traverse(o=>{o.castShadow=false})
 const targets=[]
 moving.traverse(o=>{if(o.userData.evidence)targets.push(o)})
 if(id==='fire')targets.push(...moving.children)
 const cart=id==='ball'?moving.children.at(-1):id==='clean'?moving.children.find(o=>o.position.x===-2.71):null
 const detail=lens(v(...r.full),v(...r.focus),r.fov)
 const full=lens(v(6.85,id==='wheel'?6.9:7.1,11.2),v(0,id==='wheel'?2.32:1.06,0),41),limited=lens(v(0,1,1),v(0,1,0),id==='fire'?99:75),presentation=lens(v(8,7,12),v(0,1,0),43)
 const eyes={full,limited,presentation};for(const c of Object.values(eyes)){c.aspect=width/height;c.updateProjectionMatrix()}
 const panels=Object.fromEntries(Object.keys(eyes).map(key=>{const c=document.createElement('canvas');c.width=width;c.height=height;return [key,c]}))
 const orange=new T.MeshBasicMaterial({color:0xff00ff}),orig=new Map()
 for(const root of targets)root.traverse(o=>{if(o.isMesh)orig.set(o,o.material)})
 // Fixed optical heads at the open service ends see inside enclosed machines.
 const service=id==='conveyor'?lens(v(-.33,1.54,.2),v(2.28,1.38,.2),76):id==='ball'?lens(v(1.04,1.54,-.28),v(-.95,1.47,-.23),83):null
 let orbit=[.59,.46,14],last=null
 function sync(s){
  last=s;const b=s.body,active=s.action?.startsWith('execute')
  update({...s.dynamics,engaged:active,progress:active?s.progress:0,choice:b.branch??0},s.tick)
  plumes.forEach((o,i)=>{const q=s.dynamics.smoke[i]/700;o.scale.set(Math.sqrt(q)*1.65,q*3.2,Math.sqrt(q)*1.65)})
  if(id==='dock'){const float=moving.children[0];float.rotation.z=0;float.rotation.x=-Math.asin(.52*(s.dynamics.tilt??0)/.435)}
  if(cart){if(id==='clean')cart.position.fromArray(b.cart);else cart.position.z=b.cup}
  if(id==='oven'){const loaves=moving.children[0];for(const o of loaves.children){
   o.userData.rest??=[o.position.y,o.position.z]
   const lift=active&&Number(o.position.x>0)===(b.branch??0)?Math.max(0,(s.progress-.75)*4):0
   o.position.y=o.userData.rest[0]+.12*lift;o.position.z=o.userData.rest[1]+.67*lift
  }}
  body.position.fromArray(b.p);body.rotation.y=b.angles[0]
  limited.position.copy(body.position);limited.position.y+=1.03
  const [yaw,pitch]=b.angles;limited.lookAt(limited.position.clone().add(v(Math.sin(yaw)*Math.cos(pitch),Math.sin(pitch),Math.cos(yaw)*Math.cos(pitch))))
 }
 function render(mode){
  if(!last||!eyes[mode])throw Error('Unbound sensor')
  const cam=eyes[mode],canvas=panels[mode],ctx=canvas.getContext('2d',{willReadFrequently:true})
  if(mode==='presentation'){const [a,b,d]=orbit;cam.position.set(d*Math.sin(a)*Math.cos(b),1+d*Math.sin(b),d*Math.cos(a)*Math.cos(b));cam.lookAt(0,1,0)}
  // Camera is at the robot's optical centre; exclude its own shell from its optical layer.
  body.visible=mode!=='limited';rend.render(scene,cam);ctx.drawImage(rend.domElement,0,0)
  if(mode==='full'){detail.aspect=width/height;detail.updateProjectionMatrix();rend.render(scene,detail);ctx.drawImage(rend.domElement,width*.59,height*.59,width*.41,height*.41)}
  if(mode==='full'&&service){service.aspect=width/height;service.updateProjectionMatrix();rend.render(scene,service);ctx.drawImage(rend.domElement,0,0,width*.36,height*.36)}
  body.visible=true;return canvas
 }
 function pair(s){sync(s);return [render('full'),render('limited')]}
 function evidence(mode,normalCanvas=null,groupIndex=null,threshold=0){const normal=(normalCanvas??render(mode)).getContext('2d').getImageData(0,0,width,height).data
  if(groupIndex===null){for(const o of orig.keys())o.material=orange}
  else for(const node of evidenceGroups[groupIndex])node.traverse(o=>{if(o.isMesh)o.material=orange})
  try{const masked=render(mode).getContext('2d').getImageData(0,0,width,height).data
   let count=0;for(let i=0;i<normal.length;i+=4)if(Math.max(Math.abs(normal[i]-masked[i]),Math.abs(normal[i+1]-masked[i+1]),Math.abs(normal[i+2]-masked[i+2]))>threshold)count++
   return count
  }finally{for(const [o,m] of orig)o.material=m}
 }
 const evidenceGroups=id==='fire'?[targets.filter(o=>!plumes.includes(o)),...plumes.map(o=>[o])]:targets.map(o=>[o])
 return {sync,render,pair,evidence,targetCount:evidenceGroups.length,orbit:(dx,dy,dz)=>{orbit=[orbit[0]+dx,Math.max(.12,Math.min(1.48,orbit[1]+dy)),Math.max(5,Math.min(24,orbit[2]+dz))]},dispose(){fixed.traverse(o=>{if(o.isMesh)o.geometry.dispose()});rend.dispose();rend.forceContextLoss()}}
}
// Cross-process consumers receive only a copied visual observation, the public commands and receipts.
export function visualAgent(e,s,mode){
 if(!['full','limited'].includes(mode))throw RangeError('Unknown agent sensor')
 const observe=()=>{s.sync(e.sample(e.clock()));const c=s.render(mode);return c.getContext('2d').getImageData(0,0,c.width,c.height)}
 return Object.freeze({observe,actions:()=>e.outcome()==='running'?e.legal().slice():[],execute(id){const q=e.step(id);return {accepted:q.accepted,elapsed:q.endTick-q.startTick,outcome:q.packet.outcome,image:observe()}}})
}
