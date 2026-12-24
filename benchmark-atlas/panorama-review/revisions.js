// Review-only props use the same coordinates and dynamics as the archived episode.
import {T,box,cyl,bar,group,mesh,mat} from '../assets/kit'

function needleBand(p,x){
 // Needle local +Y rotates by 1.2 - moisture*2.4 in the original meter.
 for(let i=0;i<16;i++){
  const a=1.2-(.49+i*.08/15)*2.4
  const mark=box(p,'leaf',x-.335*Math.sin(a),1.4+.335*Math.cos(a),2.515,.017,.080,.012)
  mark.rotation.z=a
 }
}
function waterControls(fixed,moving,level){
 const valves=[],streams=[]
 for(const x of level===1?[.2]:[.2,2.05]){
  const dial=fixed.children.find(o=>o.position.distanceToSquared(new T.Vector3(x,1.40,2.46))<1e-10)
  const pointer=moving.children.find(o=>o.position.distanceToSquared(new T.Vector3(x,1.4,2.52))<1e-10)
  dial.scale.multiplyScalar(1.42);pointer.scale.setScalar(1.42)
  needleBand(fixed,x)
  const stream=cyl(moving,'#75bdc9',x,1.62,.64,.022,.70)
  streams.push(stream)
  const lever=group(moving,x,.87,2.59)
  box(lever,'orange',0,.085,0,.052,.27,.075)
  valves.push(lever)
 }
 return s=>valves.forEach((v,i)=>{
  const p=s.action?.startsWith('execute')&&s.body.branch===i?s.progress:0
  v.rotation.z=-Math.PI*p/2
  streams[i].scale.x=streams[i].scale.z=1-p
 })
}
function wheelCars(fixed,moving,level){
 const rim=moving.children[0],cars=rim.children.filter(o=>o.isGroup)
 if(cars.length!==10)throw Error('Expected ten suspended cabins')
 // Raise the axle to allow an open cabin 1.32 m high above the loading deck.
 rim.position.y+=.8
 for(const z of [-.32,.32])bar(fixed,'teal',[.48,3.01,-.64+z],[.48,3.84,-.64+z],.16)
 for(const [i,car] of cars.entries()){
  car.clear()
  const color=i===0?'orange':i===2&&level===2?'lake':'porcelain'
  box(car,color,0,-.96,0,1.23,.12,1.00,.05)
  box(car,color,0,-.62,-.44,1.23,.58,.10,.04)
  for(const x of [-.56,.56]){
   bar(car,'steel',[x,-.91,-.40],[x,.42,-.40],.035)
   bar(car,'steel',[x,.42,-.40],[0,.52,0],.035)
   bar(car,'steel',[x,-.44,-.4],[x,-.44,.42],.035)
  }
 }
 const turn=moving.children.find(o=>o.isGroup&&o.position.x===-1.65)
 if(level===2){
  turn.scale.setScalar(1.55)
  for(const bar of turn.children)bar.material=mat('orange')
 }
 return (s,body)=>{
  if(!s.action?.startsWith('execute'))return
  const dest=new T.Vector3(0,-.90,0)
  cars[s.body.branch===1?2:0].localToWorld(dest)
  body.position.lerp(dest,s.progress)
 }
}
// Smooth spatial noise shapes the edge of the flame and density of the rising smoke.
function noise(x,y){
 const hash=(i,j)=>{const n=Math.sin(i*127.1+j*311.7)*43758.5453;return n-Math.floor(n)}
 const i=Math.floor(x),j=Math.floor(y)
 let u=x-i,v=y-j;u=u*u*(3-2*u);v=v*v*(3-2*v)
 return (hash(i,j)*(1-u)+hash(i+1,j)*u)*(1-v)+(hash(i,j+1)*(1-u)+hash(i+1,j+1)*u)*v
}
const fireMaps=[],puffMaps=[]
function texture(smoke,phase){
 const canvas=document.createElement('canvas');canvas.width=72;canvas.height=96
 const ctx=canvas.getContext('2d'),image=ctx.createImageData(72,96)
 for(let y=0;y<96;y++)for(let x=0;x<72;x++){
  const h=1-y/95,pos=x/71*2-1
  const grain=noise(pos*3+8,h*5-phase*.55)+.5*noise(pos*7+3,h*11-phase*.81)
  let rgba
  if(smoke){
   const r=Math.hypot(pos,(h-.5)*2)
   const a=Math.max(0,Math.min(1,(1-r)*1.7+(grain-.82)*.85))
   const shade=47+60*grain
   rgba=[shade,shade*.94,shade*.89,178*a*a*Math.min(1,Math.max(0,1-r)*7)]
  }else{
   const wind=.23*h*Math.sin(h*8+phase*.7)+.17*h*(grain-.75)
   const spread=.72*Math.pow(1-h,.67)
   const energy=spread-Math.abs(pos-wind)+(grain-.78)*(.26+.38*h)
   const alpha=Math.max(0,Math.min(1,energy*7))*Math.min(1,h*16,(1-h)*12)
   const hot=Math.max(0,Math.min(1,energy*1.55-h*.4))
   rgba=[255,64+185*hot,9+115*hot*hot,249*alpha]
  }
  image.data.set(rgba,(y*72+x)*4)
 }
 ctx.putImageData(image,0,0)
 const map=new T.CanvasTexture(canvas);map.colorSpace=T.SRGBColorSpace;return map
}
function plumeCard(parent,smoke,x,y,z,w,h,variant){
 const maps=smoke?puffMaps:fireMaps
 if(!maps.length)for(let i=0;i<8;i++)maps.push(texture(smoke,i))
 const material=new T.MeshBasicMaterial({map:maps[variant%8],transparent:true,depthWrite:false,side:T.DoubleSide})
 const card=mesh(parent,new T.PlaneGeometry(w,h),material,x,y,z)
 card.userData.puff=true
 return card
}
function fireEffects(moving){
 const cells=moving.children.slice()
 for(const [i,cell] of cells.entries()){
  cell.clear()
  for(let j=0;j<3;j++)plumeCard(cell,false,(j-1)*.16,.44+.07*(j%2),.07*(j%2),.68,.95+.15*(j%2),i+j)
  for(let j=0;j<2;j++)plumeCard(cell,true,.10*j,1.0+.39*j,-.09*j,.85+.26*j,.72+.26*j,i+j)
 }
 return s=>{
  for(const [i,cell] of cells.entries()){
   if(cell.scale.x===0)continue
   cell.children.forEach((card,j)=>{
    const phase=s.tick*4+i*3+j*2,maps=j<3?fireMaps:puffMaps
    card.material.map=maps[Math.floor(phase)%maps.length]
    card.scale.y=1+.13*Math.sin(phase*.8)
    card.position.x=(j<3?(j-1)*.16:.10*(j-3))+.06*Math.sin(phase*.57)
   })
  }
 }
}
export function smokePuffs(plume){
 for(let i=0;i<5;i++)plumeCard(plume,true,.12*Math.sin(i*2),.25+.23*i,.12*Math.cos(i*2),.72+i*.13,.69+i*.12,i)
}
export function refineScene(e,fixed,moving){
 if(e.id==='oven'){
  // Move the whole freestanding prep counter and its contents together.
  for(const part of fixed.children){
   const {x,y,z}=part.position
   if(x>0&&y>.15&&y<2&&z>=1.2&&z<=1.98)part.position.x+=1.15
  }
 }
 if(e.id==='conveyor'){
  const [parcel,following,diverter]=moving.children
  const sticks=[-1.35,-.08].map(x=>{
   const g=group(moving,x,.978,2.19)
   bar(g,'steel',[0,0,0],[.12,.20,0],.029)
   cyl(g,'orange',.12,.205,0,.073,.14).rotation.x=Math.PI/2
   return g
  })
  following.visible=e.level===2
  for(const item of [parcel,following]){
   const band=item.children[1]
   band.scale.x*=2.2
  }
  return s=>{
   const u=s.action?.startsWith('execute')?s.progress:0
   diverter.rotation.y=(s.body.branch?-.78:.25)*u
   const turn=s.body.branch?Math.min(u,Math.max(0,(parcel.position.x-2.04)/.43)):0
   parcel.position.z=.20+.52*turn
   parcel.rotation.y=-.84*turn
   sticks.forEach((g,i)=>g.rotation.x=s.body.branch===i?-.97*u:0)
  }
 }
 if(e.id==='wheel')return wheelCars(fixed,moving,e.level)
 if(e.id==='green')return waterControls(fixed,moving,e.level)
 if(e.id==='fire')return fireEffects(moving)
 if(e.id==='train'&&e.level===2){
  const signal=moving.children.find(o=>o.userData.evidence&&o.position.x===3.63)
  // The switch repeater belongs beside the observation end of the platform.
  signal.position.set(-3.74,1.64,.84)
  cyl(fixed,'teal',-3.74,1.06,.84,.071,.99)
  signal.children[0].scale.x*=1.8
  // Mark the actual switch boundary (.72) on the fixed horizontal dial.
  const a=(.72-.5)*2.4
  cyl(fixed,'porcelain',-3.74,1.575,.84,.66,.055)
  bar(fixed,'iron',[-3.74,1.61,.84],[-3.74+.63*Math.cos(a),1.61,.84-.63*Math.sin(a)],.025)
  box(signal,'orange',.50,0,0,.16,.12,.15)
 }
 if(e.id==='rotary'&&e.level===2){
  const spindle=moving.children.find(o=>o.isGroup&&o.position.x===2.94)
  spindle.scale.set(1.45,1,1.45)
  for(let i=0;i<24;i++){
   const angle=i*Math.PI/12
   cyl(fixed,i<12?'teal':'porcelain',2.94+.72*Math.cos(angle),1.17,.49-.72*Math.sin(angle),.072,.065)
  }
 }
 return ()=>{}
}
