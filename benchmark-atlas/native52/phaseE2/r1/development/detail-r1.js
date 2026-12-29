 if(s===2)each(([o],i)=>{
  const mast=group(extra,o.position.x-.63,1.60,o.position.z)
  box(mast,'teal',0,-.14,0,.05,.82,.075)
  box(mast,'brass',.045,0,0,.16,.051,.10)
  add(mast)
  update(()=>measure[i]=[o.position.y,mast.position.y])
 })
 if(s===22)each(([o],i)=>{
  const base=group(extra,o.position.x,.92,o.position.z)
  box(base,'steel',0,-.07,0,.63,.14,.45)
  const die=box(base,'iron',0,.2,0,.42,.4,.32)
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
  const shuttle=box(extra,'steel',0,.710,0,.76,.06,.72)
  const guide=box(extra,'teal',0,.643,0,.16,.065,.91)
  add(shuttle,guide)
  update((u,p,t)=>{
   const off=p&&t===3?.52:0
   guide.position.set(o.position.x,.643,o.position.z+sign*.26)
   o.position.z+=sign*off
   shuttle.position.set(o.position.x,.710,o.position.z)
   measure[i]=[o.position.x,o.position.z,off]
  })
 })
