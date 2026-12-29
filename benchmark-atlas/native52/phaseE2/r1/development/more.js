 if(s===29)each(([o],i)=>{
  const fan=group(extra,o.position.x,.035,o.position.z)
  for(let j=0;j<4;j++)oval(fan,'water',.73+.19*j,0,0,.17,.018,.07+.028*j)
  add(fan)
  update((u,p,t)=>{fan.rotation.y=o.rotation.y;measure[i]=[o.rotation.y,fan.rotation.y]})
 })
 if(s===38)each(([o],i)=>{
  const spot=oval(extra,'marine',o.position.x+.23,o.position.y-.38,o.position.z+.049,.08,.12,.009)
  add(spot)
  update((u,p,t)=>{
   const wet=.5-.48*Math.tanh(2.65*(u[i]-.21))
   spot.scale.set(.046+.13*wet,.065+.19*wet,.009)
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
  const frame=group(extra,x,.40,z+.39)
  for(const d of [-1,1])box(frame,'steel',d*.29,0,0,.05,.81,.09)
  const slats=[-.2,0,.2].map(y=>box(frame,'teal',0,y,0,.59,.13,.09))
  const front=group(extra,x,.22,z+.34)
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
  const x=o.position.x
  const duct=group(extra,x,2.54,i===2?.65:-.78)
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
