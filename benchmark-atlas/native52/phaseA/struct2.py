from editlib import *
sub("a?.width===.72&&a.height===.94&&a.depth===.09","a&&k.scale.x===.72&&k.scale.y===.94&&k.scale.z===.09")
sub('near(x,0))k.scale.z=.32','near(x,0))k.scale.z=.053')
sub('k.scale.x=.36','k.scale.x=.012')
sub("if(near(x,-3.05)&&y>.5)k.scale.x*=.52","if(near(x,-3.05)&&y>.5)k.scale.x*=.52")
sub("const a=k.geometry?.parameters","const a=k.geometry?.parameters")
sub('if(s===33){\n   // Reduce',"""if(s===33){
   // Reduce""")
sub("if(a.geometry.type==='BoxGeometry'&&a.position.y>1){allow(a);a.scale.x=.48}","if(a.geometry.type==='BoxGeometry'&&a.position.y>1){allow(a);a.scale.x=.044}")
sub(' if(s===1){',""" if(s===33||s===34||s===51){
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
 if(s===1){""")
sub('const zOfPlate=i=>path[i+1][2]+(i===1?-.34:.34)','const zOfPlate=i=>path[i+1][2]+(i===1?-.27:.26)')
sub('plate.scale.set(1.09,1.48,3.32)','plate.scale.set(1.06,1.54,3.32)')
view(34,-.68,8.8,2.1,-.59,1.21,-1.1,30)
sub('case 37:o.position.y=.408+.94*u','case 37:o.position.y=.401+.99*u')
view(37,0,4.18,5.25,0,.69,-.79,29)
sub('case 51:h[0].position.z=1.171','case 51:h[0].position.z=1.26')
sub('1.9*u-.455*j-.113','1.72*u-.455*j-.154')
view(51,0,7.8,-.78,0,.81,-.79,31)
save()
