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
