from editlib import *
sub('import {T,group','import {bake,T,group')
sub(' if(s===1){',""" // Mount a revised fixture assembly without mutating the original static batch.
 if([14,35,46].includes(s)&&r.stage.parts){
  const deck=r.stage.parts.clone()
  const near=(v,d)=>Math.abs(v-d)<.0001
  deck.traverse(k=>{
   if(!k.isMesh)return
   const {x,y,z}=k.position
   if(s===14){
    if(near(y,3.04)&&near(x,0))k.scale.z=.32
    if(near(x,-1.45)&&near(y,2.02)){k.position.z+=.58;k.scale.z=.42}
    if(near(x,1.56)&&near(y,.28)){k.position.z+=.97;k.scale.z=.32}
   }
   if(s===35){
    if(near(x,-3.14))k.position.x-=.69
    if(k.userData.viewPart==='culvert-lid')k.scale.x=.36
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
   if(a?.width===.72&&a.height===.94&&a.depth===.09){
    allow(k);k.scale.y=.12;k.position.y=.56
   }
  })
 }
 if(s===1){""")
sub('4.1-2.35*a','4.18-2.56*a')
sub('o.position.x=(i===2?1.25:-2.98)+2.93*(u+.08);o.position.z=i===1?-1.85:-.2;o.position.y=i===1?.13:.04','o.position.x=(i===2?1.15:-3.01)+2.71*(u+.08);o.position.z=i===1?-1.85:-.2;o.position.y=i===1?.13:.04')
view(14,0,10.14,-.72,0,.74,-.87,39)
view(18,2.05,9.85,3.39,1.78,0,-1.98,39)
sub('rod.position.z-=.17','rod.position.z-=.37')
sub('2.22-.78*(u+.16)','2.136-.804*u')
sub('collar.position.y=rod.position.y-.116','collar.position.y=rod.position.y-.098')
view(21,.32,3.26,5.27,.34,1.6,-.35,30)
sub('case 33:o.rotation.z=.49*Math.sin(3.2*u)','case 33:o.rotation.z=.45*Math.sin(3.2*u)')
sub('const fruits=s===26',"""if(s===33){
   // Reduce the near upright and its diagonal brace to a tubular cross-section.
   for(const a of r.env.fixtures[i===2?0:i]){
    if(i===2||a.position.z<-.15||!a.isMesh)continue
    if(a.geometry.type==='CylinderGeometry'){allow(a);a.scale.x=a.scale.z=.37}
    if(a.geometry.type==='BoxGeometry'&&a.position.y>1){allow(a);a.scale.x=.48}
   }
  }
  const fruits=s===26""")
view(33,-.25,4.8,-8.23,0,1.3,-1.05,33)
view(34,-.62,8.66,1.64,-.55,1.18,-1.04,30)
sub('o.children[0].position.y=.25','o.children[0].position.y=.282')
view(35,-2.29,8.33,-1.91,-2.33,.05,-1.87,32)
sub('o.scale.set(1.32,1.10,1.32)','o.scale.set(1.13,1.1,1.13)')
sub('(.21+u)*.209','(.21+u)*.187')
sub('if(i===2)break\n    if(a.position.y===.38&&a.isMesh){allow(a);a.scale.y=1.15;a.position.y*=1.15}',"""if(i===2)break
    if(a.position.y===.38&&a.isMesh){allow(a);a.scale.y=1.22;a.position.y*=1.22}
    if(a.position.y===.39&&a.isMesh){allow(a);a.scale.x=.32}""")
sub('case 37:o.position.y=.43+.79*u','case 37:o.position.y=.408+.94*u')
view(37,0,4.56,5.55,0,.6,-.72,31.5)
sub('i===2?.15:-.20','i===2?.25:.095')
sub('i===2?.03:-.42','i===2?.13:-.10')
view(39,0,4.5,6.42,0,.88,-.2,35)
sub('const a=.29+cl(.43+u*.65)','const a=.41+cl(.43+u*.76)')
sub('see(i,o)\n   drive(i,u=>{const a=.41','see(i,o)\n   if(i<2)o.position.z+=.47\n   drive(i,u=>{const a=.41')
view(41,0,9.42,5.27,0,1,-.67,44)
sub('o.position.set(0,o.position.y,s===45?.36:-1.78)','o.position.set(0,s===45?1.74:o.position.y,s===45?.36:-1.78)')
sub("cyl(extra,'steel',0,.52,.32,.055,1.04)","cyl(extra,'steel',0,.87,.32,.055,1.74)")
sub("box(extra,'marine',0,1.04,.29","box(extra,'marine',0,1.74,.29")
view(45,0,2.84,5.77,0,1.22,-.24,31)
view(46,.4,8.62,1.85,.26,.98,-.76,36)
sub('const q=.065+.48*(u+2.89)/5.78','const q=.012+.605*(u+2.89)/5.78')
view(50,-1.18,6.25,-1.31,-1.31,1.22,-.16,34)
sub('1.61*u-.48*j+.025','1.84*u-.455*j-.132')
sub('case 51:h[0].rotation.x=pi*u','case 51:h[0].position.z=1.171;h[0].rotation.x=pi*u')
view(51,0,8.2,-1.77,0,.81,-.8,30)
save()
