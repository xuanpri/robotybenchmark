from editlib import *
sub("if(near(x,-2.78))k.position.x-=.77","if(near(x,-2.78))k.position.x-=1.15")
view(34,-1.36,8.8,2.1,-.59,1.21,-1.1,30)
sub("if(s===37&&i<2){","""if(s===42){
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
  if(s===37&&i<2){""")
save()
