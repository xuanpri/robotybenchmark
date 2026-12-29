import {instruments,slide} from './instruments'
// A mounted experiment never constructs a scene, a camera, an agent, a light, or a room.
// All native object references come from collection/app.js load(). The mount is reversible.
import {bake,T,group,box,cyl,oval,bar,ring,pipe,mat} from '../assets/kit'
import {flow} from '../batches/sets-v4/geography'
import {follow,bottlePoint} from '../batches/sets-v4/interaction'
import {branch} from '../batches/sets-v4/tracer'
const pi=Math.PI,cl=x=>Math.min(1,Math.max(0,x)),side=[-1,1,0]
const c=['orange','lake','brass']
function ringTop(root,x,y,z,r){ring(root,'steel',x,y,z,r,.023).rotation.x=pi/2}
function copy(root,o){
 const item=o.clone()
 item.traverse(k=>{if(k.isMesh){k.castShadow=false;k.material=k.material.clone()}})
 root.add(item)
 return item
}
function local(o){o.material=o.material.clone();return o.material}
function transform(obj,x,y,z){obj.position.set(x,y,z);return obj}
function snapshot(o){return {p:o.position.clone(),q:o.quaternion.clone(),s:o.scale.clone(),v:o.visible,m:o.material}}
function reset(o,u){o.position.copy(u.p);o.quaternion.copy(u.q);o.scale.copy(u.s);o.visible=u.v;if(u.m)o.material=u.m}
export function adapt(r,s,n){
 const extra=group(r.scene),T0=r.targets.slice(),m=r.movingObjects?.slice(),props=r.props?.slice()||[]
 const tracks=[],changed=new Map(),cue=Array.from({length:n},()=>[])
 function allow(o){if(!o)throw Error('Missing native component '+s);o.traverse(k=>{if(!changed.has(k))changed.set(k,snapshot(k))});return o}
 function see(i,...os){cue[i].push(...os);for(const o of os)allow(o)}
 function drive(i,fn){tracks.push((w,j,t)=>fn(w.frames[j][i],w.a[i][2],t,w.p,w,j))}
 function clone(o){return copy(extra,o)}
 function duplicate(i,x,z,scale=1,sy=1){
  const g=group(extra,x,0,z)
  g.scale.set(scale,sy,scale)
  const source=T0[i]
  for(const o of r.env.fixtures[i]){
   const part=copy(g,o);part.position.x-=source.position.x;part.position.z-=source.position.z
  }
  const item=copy(g,source);item.position.x=0;item.position.z=0
  return item
 }
 function eachMake(fn){for(let i=0;i<n;i++)fn(i,T0[[30,44,46].includes(s)&&i<2?1-i:i])}
 // Mount a revised fixture assembly without mutating the original static batch.
 if([12,14,35,46].includes(s)&&r.stage.parts){
  const deck=r.stage.parts.clone()
  const near=(v,d)=>Math.abs(v-d)<.0001
  deck.traverse(k=>{
   if(!k.isMesh)return
   const {x,y,z}=k.position
   if(s===12&&near(y,.034)&&near(k.scale.y,.028)){k.scale.y=.004;k.position.y=.012}
   if(s===14){
    if(near(y,3.04)&&near(x,0))k.scale.z=.053
    if(near(x,-1.45)&&near(y,2.02)){k.position.z+=.58;k.scale.z=.42}
    if(near(x,1.56)&&near(y,.28)){k.position.z+=.97;k.scale.z=.32}
   }
   if(s===35){
    if(near(x,-3.14))k.position.x-=.69
    if(near(x,-2.78))k.position.x-=1.15
    if(k.userData.viewPart==='culvert-lid')k.scale.x=.012
   }
   if(s===46&&near(x,.67)&&near(y,1.62)){
    k.material=mat('glass').clone();k.material.transparent=true;k.material.opacity=.16;k.material.depthWrite=false
   }
  })
  if(s===46){
   for(const x of [-.03,1.37])box(deck,'oak',x,1.62,-.75,.044,.12,1.86)
   for(const z of [-1.65,.15])box(deck,'oak',.67,1.62,z,1.44,.12,.044)
  }
  bake(deck);allow(r.stage).visible=false;extra.add(deck)
 }
 if(s===9){
  // Open mesh safety gates retain their brass rails and hinged side posts.
  r.scene.traverse(k=>{
   const a=k.geometry?.parameters
   if(a&&k.scale.x===.72&&k.scale.y===.94&&k.scale.z===.09){
    allow(k);k.scale.y=.12;k.position.y=.56
   }
  })
 }
 if(s===33||s===34){
  r.ground.traverse(k=>{
   if(!k.isMesh)return
   const {x,y,z}=k.position
   if(s===33&&Math.abs(z+.05)<.001&&Math.abs(x)>1&&k.geometry.type==='CylinderGeometry'&&y<2){
    allow(k);k.scale.x=k.scale.z=.32
   }
   if(s===34&&k.geometry.type==='CylinderGeometry'&&y>1.11&&y<1.9&&x>-.78&&x<-.11){
    allow(k);k.scale.x=k.scale.z=.33
   }
   if(s===51&&Math.abs(y-1.67)<.001&&Math.abs(z+1.47)<.001){
    allow(k);k.position.z-=.23;k.scale.z=.30
   }
  })
 }
 if(s===6){
  // Extend the roller feed to the upstream end of the observed parcel path.
  box(extra,'rubber',-2.82,1.078,.20,4.46,.036,.89)
  for(const z of [-.22,.62]){
   box(extra,'teal',-4.18,1.01,z,1.75,.11,.075)
   for(const x of [-4.92,-3.66])box(extra,'steel',x,.5,z,.08,1,.08)
  }
 }
 if(s===11||s===15){
  const train=s===11,z=train?-.85:-1.04,top=train?.23:.17,len=train?12.2:8.25
  box(extra,'iron',0,top-.032,z,len,.061,train?.88:.65)
  for(const d of [-1,1])box(extra,'steel',0,top-.013,z+d*(train?.42:.31),len,.026,.054)
  for(let x=-len/2+.15;x<len/2;x+=.46)box(extra,'oak',x,(top-.06)/2,z,.13,top-.06,train?1.13:.86)
 }
 if(s===1){
  const loaves=allow(m[0]),pieces=loaves.children.slice(),slots=[-.48,.46,0]
  if(n===3){
   slots[0]=-.65;slots[1]=.65
   for(const o of r.trays)allow(o)
  }
  const trays=[...r.trays]
  if(n===3)trays.push(clone(trays[0]))
  // Retain the original housing and rails. Only narrow removable trays and their loaves.
  eachMake(i=>{
   const parts=i===2?pieces.slice(0,4).map(o=>clone(o)):pieces.slice(4*i,4*i+4)
   const scale=n===3?.69:1
   if(i===2)for(const a of parts){a.position.z-=.09}
   if(n===3){trays[i].scale.x=.691;trays[i].position.x=-.75+slots[i]}
   const bread=local(parts[0])
   see(i,...parts)
   for(const a of parts){a.position.x=slots[i]-(i===2?.75:0);a.scale.x*=scale}
   drive(i,(u,b,t,p)=>{
    const height=p?1.17-1.28*u:.65+1.28*u
    loaves.scale.y=1
    bread.color.setHSL(.106-.087*u,.50+.58*u,.785-1.04*u)
    parts.forEach((a,k)=>{a.position.y=(i===2?.65:0)+.046+(k?.352:.17)*height;a.scale.y=(k?.024:.22)*height})
   })
  })
  for(let i=0;i<2;i++){const sample=mat('oak').clone();const q=.45+.08*i;sample.color.setHSL(.106-.087*q,.50+.58*q,.785-1.04*q);box(extra,sample,-.86+i*.23,1.55,.507,.215,.102,.021)}
 }else if(s===3){
  const jets=r.ground.children.filter(o=>o.isMesh&&Math.abs(o.position.y-1.68)<.25&&Math.abs(Math.abs(o.position.x)-1.25)<.001&&o.geometry.parameters?.radiusTop===.024)
  if(jets.length!==2)throw Error('coffee outlets '+jets.length)
  if(n===3){
   const jet=clone(jets[0]);jets.push(jet);jet.position.set(0,1.52,-1.90)
   cyl(extra,'teal',0,1.42,-2.14,.092,1.25)
   bar(extra,'steel',[0,2,-2.14],[0,2,-1.90],.084)
   cyl(extra,'brass',0,1.83,-1.9,.12,.31)
  }
  eachMake((i,o)=>{
   const jet=jets[i],x=jet.position.x,z=jet.position.z
   const stem=cyl(extra,'brass',x,2.03,z,.05,.2),cap=cyl(extra,c[i],x,2.14,z,.113,.068)
   if(o)allow(o)
   see(i,jet,stem,cap)
   drive(i,(u,b,t,p,w)=>{
    if(o){const a=(t*.25+w.a[0][2]*2+i)*pi;o.children[0].position.set(1.25*Math.cos(a),0,1.25*Math.sin(a))}
    jet.scale.x=jet.scale.z=4.65;jet.scale.y=(p?[0,1,3,5].includes(t):t%2===0)?1.02:.62
    jet.position.y=1.68-.20*jet.scale.y;stem.scale.y=1+2.9*(u+.31);stem.position.y=1.96+.10*stem.scale.y;cap.position.y=1.96+.2*stem.scale.y
   })
  })
 }else if(s===4){
  eachMake(i=>{
   const obj=i<2?r.pots[i].pot:clone(r.pots[0].pot)
   const liquid=i<2?r.pots[i].liquid:obj.children[r.pots[0].pot.children.indexOf(r.pots[0].liquid)]
   if(i===2){
    obj.position.set(0,1.25,.23);obj.scale.set(.65,.65,.65)
    cyl(extra,'iron',0,1.15,.23,.36,.10);ringTop(extra,0,1.21,.23,.31)
   }
   allow(obj);obj.rotation.y=-2.39;see(i,liquid)
   const dyes=liquid.children.map(local)
   drive(i,u=>{const f=cl(.23+.96*u);liquid.rotation.y=u*5
    dyes.forEach((d,j)=>{d.color.setHSL(.115-.07*f,.48+.37*f,.87-.62*f-(j?.12:0));if(j)liquid.children[j].scale.set(.037+.058*f,.018+.027*f,.038+.047*f)})
   })
  })
 }else if(s===6||s===15||s===11){
  // Keep the native conveyor, train portal, track gauges and gate. The vehicles share a line.
  const src=s===15?T0[0]:m[0],native=s===6?2:1
  if(s===15)allow(T0[1]);if(s===11)allow(m[1])
  eachMake(i=>{
   const o=i<native?T0[i]:clone(src)
   see(i,o)
   if(s===11){o.scale.x=n===2?.74:.50}
   if(s===15)o.scale.x=.85
   if(s===6)o.scale.x*=.83
   if(s===6&&i===2)box(o,'brass',0,.555,0,.47,.04,.15)
   drive(i,(u,b,t,p,w,j)=>{
    if(s===6)o.position.x=-4.42+1.15*i+1.45*(u+.20)
    if(s===11){
     o.position.x=[n===2?-4.64:-4.84,n===2?1.14:.57,3.23][i]+1.56*u
     if(!i)m[1].rotation.y=2.4*(w.frames[j][1]-.5)
    }
    if(s===15){
     o.position.x=-2.71+i*2.15+1.96*(u+.40)
     if(!i)T0[1].rotation.z=p&&t===1?1.37:.12+.73*cl(.5-u)
    }
   })
  })
 }else if(s===16){
  const raft=allow(m[0])
  for(let i=0;i<n;i++){
   const x=.62+side[i]*1.04
   const buoy=group(extra,x,0,1.60)
   cyl(buoy,'teal',0,-.13,0,.24,.32);cyl(buoy,'oak',0,.046,0,.258,.064)
   cyl(buoy,c[i],0,.12,0,.104,.09)
   see(i,buoy)
   drive(i,(u,b,t,p,w,j)=>{
    buoy.position.y=.45+1.32*u;buoy.rotation.x=(u-.78)*b*.45
    const [a,d]=w.frames[j];raft.position.y=.62+.385*(a+d);raft.rotation.x=0;raft.rotation.z=Math.atan2((d-a)*.77,2.08)
   })
  }
 }else if(s===21){
  allow(m[0]);allow(m[3])
  eachMake(i=>{
   const rod=i===2?clone(m[1]):m[i+1]
   if(i===2){rod.position.x=.34;rod.position.z+=1.88;bar(extra,'teal',[.34,2.42,-.52],[.34,2.42,1.46],.085);cyl(extra,'iron',.34,2.25,1.46,.16,.32)}
   const collar=cyl(extra,c[i],rod.position.x,1.6,rod.position.z,.25,.162)
   see(i,rod,collar)
   drive(i,u=>{rod.position.y=2.24-.77*u;collar.position.y=rod.position.y-.19;if(!i)m[0].rotation.y=u*pi*2;if(i===1)m[3].rotation.y=u*2*pi})
  })
 }else if(s===27){
  eachMake((i,o)=>{
   const x=[.2,2.05,1.33][i],needle=o||clone(T0[0])
   if(!o){
    box(extra,'teal',x,.77,2.27,.53,1.54,.25,.044)
    cyl(extra,'milk',x,1.4,2.46,.28,.07).rotation.x=pi/2
    ring(extra,'orange',x,.87,2.47,.16,.035)
    needle.position.x=x
   }
   for(let j=0;j<9;j++){const a=(.49+.01*j-.5)*2.4
    box(extra,'leaf',x+.267*Math.sin(a),1.40+.267*Math.cos(a),2.502,.013,.059,.012).rotation.z=-a}
   see(i,needle);needle.scale.x*=1.62;drive(i,u=>needle.rotation.z=1.2-2.4*u)
  })
 }else if(s===31){
  const wheel=allow(m[0]),cabins=wheel.children.filter(o=>o.isGroup&&o.children.length===8)
  if(cabins.length!==10)throw Error('Cabins '+cabins.length)
  allow(m[1])
  // Cantilever the hanging cars outboard of the rim on through-axles.
  for(const a of cabins){
   a.position.z=.89
   const pin=cyl(extra,'steel',0,0,0,.051,1.24);pin.rotation.x=pi/2
   tracks.push((w,j)=>{const t=2*pi*w.frames[j][0]-pi/2
    pin.position.copy(a.position).applyAxisAngle(new T.Vector3(0,0,1),t).add(wheel.position);pin.position.z=wheel.position.z+.34})
  }
  const which=[0,2,7]
  eachMake(i=>{
   const cabin=cabins[which[i]];see(i,cabin)
   if(i===2)for(const k of [0,1])local(cabin.children[k]).color.set('#8970a6')
  })
  tracks.push((w,j,t)=>{
   wheel.rotation.z=2*pi*w.frames[j][0]-pi/2
   for(const o of cabins)o.rotation.z=-wheel.rotation.z
   m[1].rotation.y=.5*t+w.a[0][2]*6
  })
 }else if(s===36){
  for(const x of [-.133,1.313])for(const z of [-.8,.8])box(extra,x<0?'milk':'orange',x+z,.051,.78,.035,.008,2.51)
  eachMake((i,o)=>{
   o=o||clone(T0[0]);see(i,o)
   drive(i,u=>o.position.set(u,0,(n===3?[-.13,1.37,.62]:[-.03,1.18])[i]))
  })
 }else if(s===41){
  const cells=r.plumes
  eachMake(i=>{
   const o=i===2?clone(cells[0]):cells[i]
   if(i===2)o.position.set(.82,.2,-1.18)
   see(i,o)
   if(i<2)o.position.z+=.47
   drive(i,u=>{const a=.41+cl(.43+u*.76);o.scale.set(a,a*1.61,a);o.visible=true})
  })
 }else if(s===50){
  eachMake((i,o)=>{
   o=o||clone(T0[1]);see(i,o)
   if(i===2)local(o).color.set('#9770af')
   drive(i,(u,b)=>{const q=.012+.605*(u+2.89)/5.78
    const rr=(.175+.105*Math.sqrt(b))*7.21*.605/5.78
    o.position.set(-3.59+7.21*q,1.61-.40*Math.min(1,q/.37)+rr-.025,-.20)
    o.scale.setScalar(rr)
   })
  })
 }else if(r.kind){
  fromSets({r,s,n,extra,props,eachMake,allow,see,drive,clone,T0,tracks})
 }else fromCompletion({r,s,n,extra,eachMake,allow,see,drive,clone,T0,duplicate,tracks})
 instruments(extra,s,n,tracks)
 extra.traverse(o=>o.castShadow=false)
 return {cue,changed,extra,apply(w,j){for(const fn of tracks)fn(w,j,[0,1,2,3,5][j])},remove(){
  for(const [o,a] of changed)reset(o,a)
  extra.removeFromParent()
 }}
}
function fromSets({r,s,n,extra,props,eachMake,allow,see,drive,clone,T0,tracks}){
 if(s===20){
  const ships=T0.map(allow)
  eachMake(i=>{
   const cargo=i===2?clone(props[0]):props[i];see(i,cargo)
   const eye=ring(extra,c[i],0,0,0,.262,.072)
   see(i,eye)
   drive(i,(u,b,t,p,w,j)=>{
    const a=w.frames[j][0],d=w.frames[j][1]
    for(let k=0;k<2;k++){
     ships[k].position.x=(k?-1:1)*(-1.47+1.86*(a+d)*.5)
     ships[k].rotation.y=(k?-1:1)*.15*(a-d)
    }
    const yaw=ships[0].rotation.y
    cargo.position.set(ships[0].position.x+side[i]*1.22*Math.cos(yaw),i===2?.075:.035,-1.18-side[i]*1.22*Math.sin(yaw))
    cargo.rotation.y=yaw;eye.position.copy(cargo.position);eye.position.y+=.745+.19*u
   })
  });return
 }
 eachMake((i,original)=>{
  const o=original||clone(T0[0])
  const x=side[i]
  see(i,o)
  switch(s){
  case 7:case 12:{
   if(i===2){
    o.rotation.y=pi
    if(s===7)o.position.z=-1.025
    else o.position.z=-.87
   }
   drive(i,u=>{
    const a=.5+.48*Math.tanh((u+.15)*1.91)
    if(s===7)o.position.x=i===2?4.18-2.56*a:(i?-3.65:-4.02)+(i?2.93:2.19)*a
    else o.position.x=i===0?-5.04+3.24*a:i===1?1.69+3.06*a:4.95-3.33*a
   });break}
  case 8:{
   const item=i===2?clone(props[0]):props[i];see(i,item)
   if(i===2){
    o.position.z=-1.025
    for(const z of [-1.25,-.8])bar(extra,'steel',[-3.3,.11,z],[3.1,.11,z],.033)
   }
   drive(i,u=>{o.position.x=-2.85+2.54*cl(.11+.93*u);item.position.copy(o.position);item.position.x-=.12;item.position.y+=1.26;item.position.z+=.06})
   break}
  case 9:{
   if(i===2){o.position.x=0;o.position.z=-1.03;for(const d of [-1,1])bar(extra,'steel',[d*.71,0,-1.37],[d*.71,2.58,-1.37],.046)}
   drive(i,u=>o.position.y=.54+1.49*u)
   break}
  case 10:{
   if(i<2){
    const belt=box(extra,'rubber',-1.48,.74,-.6+(i?-1:1)*1.252,3.86,.02,.65)
    belt.rotation.y=(i?-1:1)*Math.atan(1.65/1.95)
   }else box(extra,'rubber',-1.84,.713,-.6,2.94,.02,.66)
   if(i===2){
    for(const d of [-1,1])box(extra,'teal',-1.84,.59,-.6+d*.39,2.93,.16,.08)
    for(let j=0;j<15;j++)cyl(extra,'steel',-3.21+j*.191,.629,-.6,.094,.764).rotation.x=pi/2
    for(const a of [-3.06,-.96])for(const d of [-1,1])box(extra,'iron',a,.29,-.6+d*.34,.09,.58,.105)
   }
   drive(i,u=>{const a=-1.39+1.31*cl(.17+u);o.position.fromArray(i<2?flow(i,a):[1.95*a,.723,-.6])})
   break}
  case 14:{
   if(i===2){
    o.position.set(0,-.21,-.20)
    o.scale.x*=.89
   }
   drive(i,u=>{o.position.x=(i===2?1.15:-3.01)+2.71*(u+.08);o.position.z=i===1?-1.85:-.2;o.position.y=.08})
   break}
  case 17:{
   if(i===2)o.scale.multiplyScalar(.92)
   drive(i,(u,b)=>{
    o.position.set(-3.96+3.26*(.25+.81*u),-.31,[-1.96,-.61,-1.29][i]+(b>.5?.046:-.046))
   });break}
  case 18:{
   if(i===2){o.position.x=1.82;o.scale.x*=.96}
   drive(i,u=>o.position.z=-2.8+3.36*u);break}
  case 30:{
   if(i===2){
    o.position.set(0,.46,-.79)
    box(extra,'oak',0,.21,-.79,1.29,.42,.75,.03);box(extra,'wood',0,.44,-.79,1.19,.04,.69)
   }
   const fruit=o.children.filter(a=>a.userData.ripe)
   const materials=fruit.map(local)
   // Trellis extensions support fruit above the neighbouring foliage.
   for(const a of fruit)bar(extra,'leaf',[o.position.x+a.position.x,1,o.position.z],[o.position.x+a.position.x,1.68,o.position.z],.026)
   cueOnly(fruit)
   drive(i,u=>fruit.forEach((a,k)=>{
    const v=cl(.42+.89*u)
    a.scale.setScalar(.19+.066*v);a.position.y=1.39-.09*v
    materials[k].color.setHSL(.368-.352*v,.87,.38+.11*v)
   }));break}
  case 32:{
   const cap=group(extra);see(i,cap)
   cyl(cap,'brass',0,0,0,.026,.49)
   oval(cap,c[i],0,.26,0,.135,.095,.135)
   const item=i===2?clone(props[0]):props[i];see(i,item)
   drive(i,(u,b,t,p,w,j)=>{
    const angle=(w.frames[j][0]+[0,-1/3,1/3][i])*pi*2
    o.position.set(2.03*Math.sin(angle),1.18+.29*Math.sin(t*.62+b*6)-(i===0&&p&&t===2?.20:0),-1.18+1.65*Math.cos(angle));o.rotation.y=angle
    cap.position.set(o.position.x,2.71,o.position.z)
    const rod=o.children.find(o=>o.userData.suspension)
    rod.scale.y=Math.max(.2,2.48-o.position.y-.35);rod.position.y=.35+rod.scale.y/2
    item.position.copy(o.position);item.position.x+=.12;item.position.y+=.54;item.position.z+=.18
   });break}
  case 35:{
   drive(i,(u,b)=>{
    const path=(i===2?.014:.182)+(.21+u)*.187
    o.scale.set(.98,1.1,.98)
    o.position.fromArray(bottlePoint(i===2?0:i,-1.82+path*2.23))
    o.rotation.y=u*2; o.position.z+=(b>.5?.068:-.068)
   });break}
  case 39:{
   const inner=i===2?clone(r.innerCurtains[0]):r.innerCurtains[i]
   see(i,inner)
   const centre=x*1.45,q=i===2?.345:1
   if(i===2){
    const item=clone(props[0]);item.position.set(0,.81,-.22);item.scale.x=.75
    bar(extra,'brass',[-.38,1.98,.07],[.38,1.98,.07],.032);box(extra,'oak',0,.746,-.06,.75,.097,.65)
   }
   drive(i,u=>{
    const gap=.08+.91*cl(u+.16)
    o.scale.x=q*(1.04-gap)/.76;inner.scale.x=q*(1.04-gap*.79)/.58
    o.position.set(centre-q*(1.04+gap)/2,.14,i===2?.25:.095)
    inner.position.set(centre+q*(1.04+.79*gap)/2,.14,i===2?.13:-.10)
   });break}
  case 46:{
   if(i===2){
    box(extra,'oak',1.52,.789,-.72,2.81,.116,.52)
    for(const xx of [.29,2.65])box(extra,'teal',xx,.39,-.72,.13,.78,.33)
    o.children.forEach((part,j)=>{part.visible=j>=7;part.position.z=-.72})
    for(const d of [-1,1])box(extra,'iron',1.51+d*.118,.87,-.72,.05,.08,.55)
   }
   const lever=bar(extra,'brass',[.25,1.43,-.72],[1.07,1.43,-.72],.039)
   drive(i,(u,b,t,p)=>{
    lever.visible=!!p&&i===0
    lever.rotation.z=t>=2?-.36:0
    const front=7+6*cl(.34+1.01*u)
    o.children.forEach((part,k)=>{part.rotation.z=-1.35*cl(front-k+(k===10&&t>=2&&p?8:0))})
   });break}
  case 52:{
   // The observation ends before the first dye reaches the mixer.
   // Do not carry the native demo's already filled chamber into a different world.
   o.children.slice(10).forEach(a=>a.visible=false)
   const path=branch(i===2?0:i).map(([a,b,z],k)=>[a,b,i===2?-1.64:z])
   if(i===2){
    pipe(extra,'glass',path,.168)
    o.children.slice(10).forEach(a=>a.visible=false)
    cyl(extra,'glass',1.07,1.38,-1.64,.16,.74)
    box(extra,'brass',1.55,1.24,-1.64,.33,.065,.067)
   }
   const beads=o.children.slice(0,9),gauge=o.children[9]
   const dyes=beads.map(local);dyes.push(local(gauge))
   drive(i,(u,b)=>{
    const head=.16+.64*cl(u+.19)
    beads.forEach((a,k)=>{a.visible=true;a.position.fromArray(follow(path,head-.016*(8-k)))})
    gauge.position.z=path[0][2];gauge.scale.y=.117+.57*head;gauge.position.y=1.04+gauge.scale.y/2
    dyes.forEach(m=>m.color.setHSL((190-156*b)/360,.84,.43))
   });break}
  default:throw Error('sets '+s)
  }
  function cueOnly(objects){for(const a of objects)allow(a)}
 })
}
function fromCompletion({r,s,n,extra,eachMake,allow,see,drive,clone,T0,duplicate,tracks}){
 if(s===34||s===48){
  const car=s===48,o=allow(T0[0])
  const path=car?[[-3,1.85,-1.14],[-1.3,1.10,-.80],[.28,.72,-1.33],[1.3,.61,-.76]]:[[-2.8,1.5,-1.64],[-1.4,1.28,-.44],[.20,1.08,-1.6],[1.18,.91,-.62]]
  const zOfPlate=i=>path[i+1][2]+(i===1?-.27:i===0?.416:.26)
  eachMake(i=>{
   let plate
   if(car){
    const z=[-1.51,.01,-.75][i]
    if(i===2){bar(extra,'steel',path[3],[2.55,.55,z],.085);cyl(extra,'iron',2.55,.25,z,.09,.50)}
    plate=box(extra,c[i],2.54,.64,z,.46,.09,.38,.03)
   }else{
    const [x,y,z]=path[i+1]
    plate=r.ground.children.find(k=>Math.abs(k.position.x-x)<.001&&Math.abs(k.position.y-y-.16)<.001&&Math.abs(k.position.z-z+.07)<.001)||box(extra,'rubber',x,y+.16,z-.07,.71,.24,.095,.035)
   }
   see(i,plate)
   drive(i,(u,b,t,p)=>{
    if(car)plate.rotation.z=.9*(.5-u)+.5*(b-.5)
    else {
     plate.scale.set(1.06,1.54,4.57)
     plate.rotation.y=.25+b+(p&&t===1?1:0)
     plate.position.z=zOfPlate(i)
     if(!i){o.children[0].scale.setScalar(.235);o.children[0].position.y=.28}
    }
    if(i)return
    const k=cl(u+(s===34&&p&&t===1?.16:0))*3,a=Math.min(2,Math.floor(k))
    o.position.set(...path[a].map((v,l)=>v+(path[a+1][l]-v)*(k-a)))
   })
  });return
 }
 eachMake((i,o)=>{
  if(i===2){
   const z=T0[0].position.z
   if(s===13){
    o=duplicate(0,-3.86,1.82,1)
    box(extra,"concrete",-4.68,-.12,1.82,1.02,.24,2.64)
    for(const x of [-4.94,-2.78])box(extra,'steel',x,2.13,1.82,.14,4.26,.22)
    box(extra,'teal',-3.86,4.27,1.82,2.32,.18,.32)
   }else if([19,43,44].includes(s)){
    const x=s===19?3.41:0
    o=clone(T0[0]);o.position.x=x;o.scale.x*=s===19?.49:.68
    if(s===19){
     for(const d of [-1,1])box(extra,'concrete',x+d*.57,.4,z,.11,.84,3.32)
     for(const d of [-1,1])box(extra,'teal',x,.4,z+d*1.62,1.07,.77,.10)
    }else box(extra,s===43?'iron':'concrete',x,.046,z,1.14,.09,3.27)
   }else if(s===25){
    o=clone(T0[0]);o.position.set(.25,1.24,-.68);o.scale.set(.65,1,.65)
    cyl(extra,'iron',.25,1.04,-.68,.39,.15)
   }else if(s===45||s===47){
    o=clone(T0[0]);o.position.set(0,s===45?1.74:o.position.y,s===45?.36:-1.78)
    if(s===45){
     cyl(extra,'steel',0,.87,.32,.055,1.74)
     box(extra,'marine',0,1.74,.29,.70,.46,.09,.023)
     box(extra,'steel',0,.33,-.93,1.08,.13,1.01)
     for(const x of [-.53,.53])box(extra,'iron',x,1.24,-1.12,.095,2.48,.13)
     box(extra,'teal',0,2.46,-1.12,1.16,.19,.51)
     box(extra,'oak',0,.69,-.93,.66,.58,.68,.034)
     for(const x of [-.24,.24])box(extra,'iron',x,.69,-.93,.041,.60,.69)
    }
    else bar(extra,'steel',[0,2.59,-.98],[0,2.59,-1.78],.068)
   }else if(s===42){
    o=clone(T0[0]);o.position.x=0;o.position.y=.91
   }else o=duplicate(0,s===5?-.50:0,({24:-.13,28:.04,33:-2.12,49:-.2})[s]??z,({2:.86,5:.72,19:.34,22:.86,23:.54,24:.65,26:.52,28:.39,29:.75,33:.78,37:.42,38:.54,40:.8,43:.58,44:.58,49:.78,51:.71})[s])
  }
  see(i,o)
  const h=o.children,paint=s===23||s===38?local(h[0]):null
  if(s===2){
   // A continuous milk head connects the rising bubbles to the pot.
   const column=cyl(extra,'milk',0,0,0,.53,1)
   column.position.copy(o.getWorldPosition(new T.Vector3()))
   column.scale.x=column.scale.z=i===2?.86:1
   drive(i,u=>{column.scale.y=.113+.87*u;column.position.y=1.397+column.scale.y/2})
  }
  if(s===49){
   // Needle-valve travel, physically fixed to the sight glass. Independent of the volume dispensed.
   const pos=o.getWorldPosition(new T.Vector3())
   const z=pos.z-.1
   cyl(extra,'steel',pos.x,1.474,z,.035,.18)
   const setOpening=slide(extra,pos.x,1.635,z,i===2?.48:.62,0,c[i])
   drive(i,(_,h)=>setOpening(h))
  }
  if(s===51){
   // Continuous anti-slip skin directly on the rollers at each rack elevation.
   const v=o.getWorldPosition(new T.Vector3())
   box(extra,'rubber',v.x,v.y-.016,v.z,i===2?.89:1.24,.015,2.41)
  }
  if(s===29){
   // Flared spray head at the end of the pivoting brass feed tube.
   const nozzle=cyl(extra,'brass',0,0,0,.091,.11)
   const end=new T.Vector3(.55,.03,0)
   drive(i,u=>{o.rotation.y=4.6*u;nozzle.position.copy(o.localToWorld(end.clone()));nozzle.scale.setScalar(i===2?.75:1)})
   for(const stream of h.slice(1))stream.scale.x=stream.scale.z=2.28
  }
  if(s===42){
   // Smoke texture cards should face the Full lens, including elevated views.
   o.traverse(k=>{if(k.userData.puff){k.rotation.order='YXZ';k.rotation.y=-k.parent.rotation.y;k.rotation.x=-1.19}})
  }
  if(s===37){
   const liquid=mat('lake').clone();liquid.transparent=true;liquid.opacity=.58;liquid.depthWrite=false
   const fill=box(extra,liquid,0,0,0,1.78,1,1.32,.018)
   const pos=o.getWorldPosition(new T.Vector3())
   fill.position.copy(pos);if(i===2)fill.scale.x=fill.scale.z=.42
   drive(i,u=>{fill.scale.y=.21+.99*u;fill.position.y=.19+fill.scale.y/2})
  }
  if(s===37&&i<2){
   for(const a of r.env.fixtures[i]){
    if(a.position.y===.38&&a.isMesh){allow(a);a.scale.y=1.09;a.position.y=.545}
    if(a.position.y===.39&&a.isMesh){allow(a);a.scale.x=.24;a.scale.y=1.09;a.position.y=.545}
    else if(a.position.y===.43&&a.isMesh){allow(a);a.scale.y=.92;a.scale.x=1.56;a.position.y=.61}
    else if(a.position.y===.77&&a.isMesh){allow(a);a.position.y=1.085;a.scale.y=.03}
    else if(a.position.y===.76&&a.isMesh){allow(a);a.position.y=1.09}
   }
  }
  if(s===33){
   // Reduce the near upright and its diagonal brace to a tubular cross-section.
   for(const a of r.env.fixtures[i===2?0:i]){
    if(i===2||a.position.z<-.15||!a.isMesh)continue
    if(a.geometry.type==='CylinderGeometry'){allow(a);a.scale.x=a.scale.z=.37}
    if(a.geometry.type==='BoxGeometry'&&a.position.y>1){allow(a);a.scale.x=.044}
   }
  }
  const fruits=s===26?h.filter((k,j)=>j%2===1).map(local):[]
  drive(i,(u,b,t,p)=>{
   const q=cl(.27+.91*u),maturity=.5+.48*Math.tanh(2.65*(u-.21)),pulse=p&&(t===1||t===3)
   switch(s){
    case 2:o.position.y=1.607+.87*u;h.forEach((k,j)=>k.scale.y=.12+.16*maturity+.034*Math.sin(j+u*10));break
    case 5:h.at(-1).scale.set(1+.054*maturity,1.51-1.12*maturity,1+.032*maturity);break
    case 13:o.position.y=1.78-1.64*q;h[0].scale.set(2.51,4.82,1.52);h[0].position.z=1.47;h[0].position.y=1.13+1.26*(1-maturity)-o.position.y;break
    case 19:o.position.y=.18+.66*maturity;break
    case 22:o.position.y=1.49-.88*u-(pulse?.135:0);break
    case 23:o.position.y=.93;paint.color.setHSL(.122-.156*u,.97,.65-.65*u);break
    case 24:o.rotation.set(0,-1.35+3.5*u,0);break
    case 25:h.slice(1).forEach(a=>{a.scale.x=1.56;a.scale.z=1.56});o.rotation.y=2*pi*u;break
    case 26:fruits.forEach((m,k)=>{m.color.setHSL(.32*(1-maturity),.87,.45);h[k*2+1].scale.set(.115+.08*maturity,.14+.085*maturity,.115+.08*maturity)});break
    case 28:o.scale.set(i===2?2.5:1.36,1.36,1);h[1].scale.set(3.44,1.37,1);h[1].rotation.z=1.45-4*u;break
    case 29:o.rotation.y=4.6*u;break
    case 33:o.rotation.z=.36*Math.sin(3.2*u);break
    case 37:o.position.y=.401+.99*u;break
    case 38:paint.color.setHSL(.56-.13*u,.78-.82*u,.27+.95*u);h[0].scale.y=1.16-.36*maturity;h[0].position.y=-.48*h[0].scale.y;break
    case 40:h[0].rotation.y=8*u+(pulse?1.23:0);h.slice(1).forEach((k,j)=>{
      const f=.03+.40*(u+.18)+j*.145+(pulse?.075:0)
      k.visible=true;k.position.set(.048*Math.sin(j*2),-.052-.52*f,.014+.65*f)
      k.scale.set(.065,.052,.068)
     });break
    case 42:o.position.y=i===2?.91:.05;o.position.z=(i===2?.82:-.83)+1.15*u;o.scale.y=1.35+.52*u;o.scale.x=.95+.48*u;o.scale.z=.91+.42*u;break
    case 43:{const level=.5+.46*Math.tanh(2*u);o.position.y=.10+.17*level;o.scale.z=.30+1.37*level};break
    case 44:h.forEach((k,j)=>{k.rotation.x=0;k.rotation.z=-1.43*cl(6*(.5+.48*Math.tanh(1.86*u))-j+(p&&j===3&&t>=2?6:0))});break
    case 45:h[1].scale.set(3.17,1.28,1);h[1].position.z=.105;h[1].rotation.z=-.97+2.43*u;break
    case 47:o.rotation.z=.29*u;break
    case 49:h[0].scale.x=h[0].scale.z=1.77;h[0].scale.y=p&&t===2?.06:.37+1.38*u;h[0].position.y=-.15*h[0].scale.y;if(h[2])h[2].position.y=.09+.176*maturity;break
    case 51:h[0].position.z=1.171;h[0].rotation.x=pi*u;h.slice(1).forEach((k,j)=>k.position.z=1.9*u-.455*j-.113);break
    default:throw Error('missing '+s)
   }
  })
 })
}
