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
  const spoon=group(extra,anchor.x,anchor.y+.44,anchor.z-.30)
  oval(spoon,'steel',0,0,0,.17,.082,.145)
  oval(spoon,'brass',0,.04,0,.15,.055,.13)
  bar(spoon,'steel',[0,0,-.1],[0,.30,-.56],.032)
  const flow=cyl(extra,'brass',anchor.x,anchor.y+.2,anchor.z,.053,.43)
  add(spoon,flow)
  update((u,p,t)=>{
   const pouring=p&&t===2
   spoon.rotation.x=pouring?1.1:0
   spoon.position.z=anchor.z+(pouring?-.06:-.30)
   flow.visible=!!pouring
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
 if(s===14)for(const z of [-1.85,-.2])for(const start of [-3.45,1.05])ruler(start,.08,z-.40,'x',.20,2.2)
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
