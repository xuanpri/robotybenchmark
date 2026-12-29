// Local, reversible fittings on the existing rig. Both eyes share these meshes.
function eventMount({s,n,r,cue,tracks,extra,T0,m,allow}){
 const parts=[],measure=[]
 const each=fn=>cue.forEach((objects,i)=>fn(...[objects,i]))
 const update=fn=>tracks.push((w,j,t)=>fn(w.frames[j],w.p,t,w))
 const add=(...os)=>parts.push(...os)
 if(s===3)each(([jet],i)=>{
  // A severed column falls away from the outlet while the pump is shut.
  add(jet)
  update((u,p,t)=>{
   const off=p&&t===2
   if(off){jet.scale.y=.66;jet.position.y=1.68-.2*jet.scale.y-.19}
   measure[i]=[jet.position.y+.2*jet.scale.y,jet.scale.y]
  })
 })
 // Narrow scale rails attached to the existing equipment. All graduations are static.
 function ruler(x,y,z,axis,pitch,length,height=.10){
  const g=group(extra,x,y,z)
  if(axis==='y')g.rotation.z=pi/2
  if(axis==='z')g.rotation.y=-pi/2
  box(g,'teal',length/2,0,0,length+.04,height,.035)
  for(let k=0;k*pitch<=length+1e-7;k++)
   box(g,k%5?'milk':'brass',k*pitch,0,0,Math.min(.025,.3*pitch),height*(k%5?.61:1),.045)
  add(g)
 }
 if(s===4)each(([liquid],i)=>{
  const anchor=liquid.getWorldPosition(new T.Vector3())
  const spoon=group(extra,anchor.x,anchor.y+.69,anchor.z+.69)
  oval(spoon,'steel',0,0,0,.17,.082,.145)
  oval(spoon,'brass',0,.04,0,.15,.055,.13)
  bar(spoon,'steel',[0,0,-.1],[0,.30,.56],.032)
  const flow=cyl(extra,'brass',anchor.x,anchor.y+.47,anchor.z+(i===2?.50:.35),.034,.42)
  if(i===2)spoon.scale.setScalar(.67)
  add(spoon,flow)
  update((u,p,t)=>{
   const pouring=p&&t===2
   spoon.rotation.x=pouring?-.95:0
   spoon.position.z=anchor.z+(pouring?(i===2?.55:.37):.69)
   flow.visible=!!pouring;spoon.visible=!!p&&t>0&&t<4
   measure[i]=[spoon.rotation.x,flow.visible]
  })
 })
 if(s===5)each(([o],i)=>{
  const x=o.position.x,z=o.position.z
  const vent=group(extra,x,1.64,z-.49)
  box(vent,'teal',0,0,0,.63,.26,.15,.03)
  for(let k=-1;k<=1;k++)box(vent,'steel',0,k*.067,.079,.55,.025,.035)
  bar(vent,'steel',[0,-.12,0],[0,-.86,0],.035)
  const ribbons=[-.19,0,.19].map(dx=>box(vent,'lake',dx,-.03,.10,.052,.32,.019))
  add(...ribbons)
  update((u,p,t)=>{const wind=p&&t===2
   for(const a of ribbons){a.rotation.x=wind?-1.31:-.14;a.position.z=wind?.24:.12;a.position.y=wind?-.04:-.14}
   measure[i]=[ribbons[0].rotation.x,o.children.at(-1).scale.y]
  })
 })
 if(s===8)for(const z of [-1.85,-1.025,-.2]){
  ruler(-3.05,.16,z-.36,'x',.18,2.34)
  for(let k=0;k<=13;k++)box(extra,'steel',-3.05+.18*k,.28,z-.36,.033,.26,.04)
 }
 if(s===9)each(([o],i)=>ruler(o.position.x+.79,.08,o.position.z-.39,'y',.10,1.8,.12))
 if(s===13)each(([o],i)=>ruler(o.position.x-.49,.07,o.position.z-.37,'y',.1,2.4,.14))
 if(s===14)for(const z of [-1.85,-.2])for(const start of [-3.45,1.05]){ruler(start,.36,z+.70,'x',.20,2.2);for(const x of [start,start+2.2])box(extra,'steel',x,.18,z+.70,.04,.36,.04)}
 if(s===18)each(([o],i)=>{
  const x=o.position.x+.55
  for(let j=0;j<14;j++){
   const z=-3.83+.25*j
   const post=cyl(extra,'teal',x,-.19,z,.043,.80)
   cyl(extra,j%3?'milk':'brass',x,.20,z,.046,.10)
   add(post)
  }
 })
 if(s===28)each(([o],i)=>{
  const frame=group(extra,o.position.x,o.position.y+.52,o.position.z)
  bar(frame,'steel',[0,-.5,0],[0,0,0],.034)
  box(frame,'teal',0,0,0,.60,.27,.11,.025)
  const cell=box(frame,'lit',0,0,.065,.52,.19,.025)
  const tint=local(cell)
  add(cell)
  update((u,p,t)=>{const shade=p&&t===1
   tint.color.set(shade?'#405158':'#ffe4b1')
   measure[i]=[tint.color.getHex(),o.children[1].rotation.z]
  })
 })
 if(s===51){
  each(([o],i)=>ruler(o.position.x+.38,o.position.y+.18,-1.55,'z',.10,1.70))
 }
 if(s===29)each(([o],i)=>{
  const fan=group(extra,o.position.x,.035,o.position.z)
  for(let j=0;j<4;j++)oval(fan,'water',.73+.19*j,0,0,.17,.018,.07+.028*j)
  add(fan)
  update((u,p,t)=>{fan.rotation.y=o.rotation.y;measure[i]=[o.rotation.y,fan.rotation.y]})
 })
 if(s===38)each(([o],i)=>{
  const spot=oval(extra,'marine',o.position.x+(i===2?.11:.24),o.position.y-.24,o.position.z+.049,.08,.12,.009)
  add(spot)
  update((u,p,t)=>{
   const wet=.5-.48*Math.tanh(2.65*(u[i]-.21))
   spot.scale.set((i===2?.48:1)*(.035+.096*wet),(i===2?.54:1)*(.05+.136*wet),.009)
   measure[i]=[spot.scale.x*spot.scale.y]
  })
 })
 if(s===40)each(([o],i)=>{
  const {x,z}=o.position
  const tray=group(extra,x,.365,z+.63)
  cyl(tray,'milk',0,0,0,.27,.11,.32)
  cyl(tray,'steel',0,-.21,0,.10,.36)
  const heaps=[-1,1].map(d=>{
   const g=group(tray,d*.12,.094,0)
   for(const a of [-1,0,1])oval(g,'oak',a*.038,a===0?.051:0,a*.071,.062,.052,.06)
   return g
  })
  add(...heaps)
  update((u,p,t)=>{heaps.forEach((a,j)=>a.visible=t>=(j?3:1)&&!!p)
   measure[i]=heaps.map(a=>a.visible)
  })
 })
 if(s===41)each(([o],i)=>{
  const sign=i===1?-1:1,x=o.position.x,z=o.position.z
  const frame=group(extra,x,.40,z+1.16)
  for(const d of [-1,1])box(frame,'steel',d*.29,0,0,.05,.81,.09)
  const slats=[-.2,0,.2].map(y=>box(frame,'teal',0,y,0,.59,.13,.09))
  const front=group(extra,x,.22,z+1.14)
  for(let k=0;k<3;k++)oval(front,'iron',sign*k*.15,.075*k,0,.165,.14,.17)
  add(front,...slats)
  update((u,p,t)=>{
   const f=.65+.5*u[i]
   front.position.x=x+sign*f
   slats.forEach(a=>a.rotation.x=p&&t===2?-1.1:.55)
   measure[i]=[f,slats[0].rotation.x]
  })
 })
 if(s===42)each(([o],i)=>{
  const x=o.position.x+(i===1?-1:1)*1.06
  const duct=group(extra,x,2.54,i===2?1.95:-1.9)
  box(duct,'steel',0,.25,0,.66,.53,.5);box(duct,'teal',0,0,0,.86,.12,.62)
  const smoke=group(duct,0,-.5,0)
  for(const d of [-1,0,1])oval(smoke,'iron',.21*d,.06*d,0,.21,.24,.19)
  add(smoke)
  update((u,p,t)=>{smoke.position.y=-.53-.62*u[i];measure[i]=[smoke.position.y]})
 })
 if(s===49)each(([o],i)=>{
  const lower=cyl(extra,'orange',o.position.x,o.position.y-.205,o.position.z,.134,.17)
  add(lower,o.children[0])
  update((u,p,t)=>{
   lower.visible=!!p&&t===2
   measure[i]=[o.children[0].scale.y,lower.visible]
  })
 })
 if([7,16,30,47].includes(s))each(([o],i)=>{
  if(!i)add(o)
  update((u,p,t)=>{measure[i]=[u[i],o.position.x,o.position.y]})
 })
 if(s===32)each(([o,cap,item],i)=>{
  if(!i)add(o)
  update((u,p,t)=>{
   if(!i&&p&&t===2){
    o.position.y=.69;item.position.y=o.position.y+.54
    const rod=o.children.find(a=>a.userData.suspension)
    rod.scale.y=2.48-o.position.y-.35;rod.position.y=.35+rod.scale.y/2
   }
   measure[i]=[o.position.x,o.position.y,o.position.z]
  })
 })
 if(s===2)each(([o],i)=>{
  const mast=group(extra,o.position.x-.78,1.60,o.position.z)
  box(mast,'teal',0,.14,0,.05,.98,.075)
  for(let k=-2;k<=7;k++)box(mast,'brass',.045,k*.072,0,.16,.025,.10)
  add(mast)
  update(()=>measure[i]=[o.position.y,mast.position.y])
 })
 if(s===22)each(([o],i)=>{
  const base=group(extra,o.position.x,.92,o.position.z)
  box(base,'steel',0,-.07,0,.63,.14,.45)
  const die=box(base,'iron',0,.2,0,.22,.4,.18)
  add(die)
  update((u,p,t)=>{
   const top=o.position.y-.13
   const clearance=p&&t===3?0:p&&t===1?.11:.23
   die.scale.y=Math.max(.015,top-.92-clearance)
   die.position.y=top-.92-die.scale.y/2
   measure[i]=[top,top-die.scale.y,.92]
  })
 })
 if(s===35){
  for(const [x,z] of [[-2.43,-2.38],[-2.24,-3.13],[-3.44,-1.3]]){
   const edge=group(extra,x,.015,z)
   box(edge,'oak',0,0,.55,.085,.07,1.18)
   for(let k=0;k<=22;k++)box(edge,k%5?'milk':'brass',0,.036,k*.05,.095,.025,.019)
   for(const dz of [0,1.1])cyl(edge,'oak',0,-.39,dz,.062,.76)
   add(edge)
  }
 }
 if(s===43)each(([o],i)=>{
  const pole=group(extra,o.position.x+.56,0,-.79)
  box(pole,'teal',0,.51,0,.072,1.02,.09)
  const float=box(pole,'brass',0,.29,0,.16,.05,.13)
  const needle=box(pole,'orange',0,.6,0,.25,.05,.14)
  ruler(o.position.x+.67,.33,-.79,'y',.036,.72,.14)
  add(float,needle)
  update(()=>{
   float.position.y=o.position.y+.16
   needle.position.y=.33+(float.position.y-.26)*5.2
   measure[i]=[float.position.y,needle.position.y]
  })
 })
 if(s===10)each(([o],i)=>{
  if(i===2)return
  const sign=i? -1:1
  // A telescoping take-off plate carries the parcel outward after the pause.
  const shuttle=box(extra,'steel',0,.702,0,.76,.076,.72)
  const guide=box(extra,'teal',0,.595,0,.16,.065,.91)
  add(shuttle,guide)
  update((u,p,t)=>{
   const off=p&&t===3?.40:0
   guide.position.set(o.position.x,.595,o.position.z+sign*.26)
   o.position.z+=sign*off
   shuttle.position.set(o.position.x,.702,o.position.z)
   measure[i]=[o.position.x,o.position.z,off]
  })
 })
 if(s===44||s===46)each(([o],i)=>{
  const blocks=o.children,dom=s===46,idx=dom?13:5
  const last=blocks[idx],prev=blocks[idx-1]
  add(last)
  update((u,p,t)=>{
   const phase=dom?7+6*cl(.34+1.01*u[i]):6*(.5+.48*Math.tanh(1.86*u[i]))
   const slope=dom?-1.35:-1.43
   // Let the normal propagation reach the old intercept naturally. A
   // bypass trips the end piece before its immediate neighbour tips.
   const old=dom?10:3
   if(dom)blocks[old].rotation.z=slope*cl(phase-old)
   last.rotation.z=slope*cl(phase-idx+(p&&t>=2?8:0))
   measure[i]=[prev.rotation.z,last.rotation.z,phase]
  })
 })
 if(s===34){
  const ball=T0[0]
  const bed=group(extra,-.72,1.145,-.11)
  const ramp=box(bed,'rubber',0,0,0,1.76,.072,.75)
  ramp.rotation.y=-.42;ramp.rotation.z=-.10
  for(const d of [-1,1])bar(bed,'steel',[d*.54,-1.11,d*.23],[d*.54,-d*.06,d*.23],.055)
  add(ball)
  update((u,p,t)=>{
   if(p&&t>0&&t<=3){
    const q=u[0]
    if(t===1)ball.position.set(-1.66+.76*q,1.325,-.69+.71*q)
    else ball.position.set(-1.40+2.65*q,1.30-.25*q,-.44+1.21*q)
   }
   measure[0]=ball.position.toArray()
  })
 }
 if(s===15){add(T0[1]);update(()=>measure[0]=[T0[1].rotation.z])}
 if(s===21){add(m[0],m[3]);update(()=>measure[0]=[m[0].rotation.y,m[3].rotation.y])}
 if(s===50)r.full.setViewOffset(512,320,9,0,512,320)
 if(s===48){
  const car=T0[0],pad=box(extra,'brass',0,.18,.29,.21,.08,.11)
  const arm=box(extra,"steel",0,0,0,.021,.021,.34);add(pad,arm)
  update((u,p,t)=>{const y=p&&t===1?.07:.24;pad.position.copy(car.position);pad.position.z+=.46;pad.position.x-=.25;arm.position.copy(car.position);arm.position.z+=.29;arm.position.x-=.25;arm.position.y+=y;pad.position.y+=y;measure[0]=[y,car.position.x]})
 }
 return ()=>({parts,measure:structuredClone(measure)})
}
