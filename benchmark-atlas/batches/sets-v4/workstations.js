import {group,box,cyl,oval,bar,ring,crate} from '../../assets/kit'
export function station(p,k){
 const block=(m,x,y,z,w,h,d)=>box(p,m,x,y,z,w,h,d)
 const post=(x,z,h)=>block('steel',x,h/2,z,.085,h,.085)
 switch(k){
 case 'forklift':
  for(const x of [-3.1,-2.36,-1.62])for(let j=0;j<3;j++)crate(p,x,j*.60,.50,.69)
  block('concrete',1.72,1.18,-3.81,5.32,2.36,.16)
  for(const x of [.75,2.96]){block('brass',x,.033,.48,1.25,.025,.10);block('oak',x,.94,-3.68,1.48,1.88,.18)}
  break
 case 'rack':
  for(const x of [-.36,1.63]){for(const dx of [-.53,.53])post(x+dx,.34,1.9)
   for(const y of [.52,1.2]){block('wood',x,y,.33,1.19,.11,.40);crate(p,x,y+.06,.33,.57)}}
  break
 case 'lift':
  for(const x of [-1.3,1.3]){post(x-.73,.38,1.68);post(x+.73,.38,1.68)}
  block('concrete',-2.46,.51,.13,.58,1.02,.94)
  break
 case 'parcel':
  block('teal',-.25,1.07,-.04,2.38,.92,.12).userData.viewPart='drive-side';block('teal',-.25,1.53,-.64,2.38,.10,1.28).userData.viewPart='drive-lid'
  for(const x of [.34,.68]){bar(p,'steel',[x,.56,.08],[x,.94,.35],.048);oval(p,'orange',x,.94,.35,.085,.085,.085)}
  break
 case 'traffic':{
  const van=group(p,-1.68,0,.05);block('porcelain',-1.68,.88,.05,2.15,1.37,.81).userData.viewPart='van-body'
  box(van,'teal',1.24,.58,0,.55,.74,.8);for(const x of [-.75,.84])for(const z of [-.36,.36])cyl(van,'rubber',x,.24,z,.22,.13).rotation.x=Math.PI/2
  for(let n=0;n<7;n++)block('porcelain',2.55,.034,-2.05+.34*n,1.2,.028,.15)
  break}
 case 'walkway':{
  const ramp=block('steel',.775,.11,.84,1.60,.12,.93);ramp.rotation.z=Math.atan(.34/1.55)
  block('steel',1.56,.28,-.12,1.02,.12,2.85)
  block('concrete',-1.45,2.02,.98,2.7,.25,2.0);block('concrete',-1.63,1.05,.11,1.75,1.9,.16).userData.viewPart='mezzanine-side'
  for(const x of [-2.7,-.2])post(x,2.1,2)
  break
 }
 case 'crate':
  for(const x of [1.30,2.85]){cyl(p,'teal',x+.35,.40,.55,.18,.8);ring(p,'brass',x+.35,.77,.71,.22,.045)}
  break
 case 'ferry':{
  block('wood',-4.02,.18,2.85,.88,.60,1.12)
  const ramp=block('wood',-2.6,.18,2.85,2.08,.12,1.12);ramp.rotation.z=-Math.atan(.48/2)
  for(const z of [2.27,3.43])bar(p,'steel',[-3.60,1.08,z],[-1.60,.60,z],.044)
  block('oak',-1.05,2.16,1.93,3.48,.20,1.75);block('teal',-1.13,.93,1.0,1.32,1.86,.14)
  for(const x of [-2.35,1.9]){post(x+.55,.6,1.4);block('brass',x+.55,1.1,.6,.24,.3,.20)}
  break
 }
 case 'transfer':
  for(const x of [-1.05,1.65]){post(x,.30,2.72);block('brass',x,2.68,-1.26,.17,.15,3.35);block('marine',x,.66,.44,.45,.54,.3)}
  break
 case 'crop':
  for(const x of [-1.62,1.62])for(let j=0;j<6;j++){post(x,-3.2+j*.49,1.45);oval(p,'leaf',x,1.07,-3.2+j*.49,.56,.43,.32)}
  break
 case 'carousel':
  cyl(p,'clay',0,.94,-1.18,.78,1.9).userData.viewPart='carousel-core';for(let j=0;j<12;j++){const a=j*Math.PI/6;bar(p,'brass',[.78*Math.cos(a),.13,-1.18+.78*Math.sin(a)],[.78*Math.cos(a),1.84,-1.18+.78*Math.sin(a)],.036)}
  break
 case 'bottle':
  for(const x of [-1.55,0,1.55]){for(let j=0;j<(x>1?3:7);j++)block('steel',x-.68+j*.225,.73,-2.40,.046,.105,.76).userData.viewPart='culvert-lid';block('concrete',x>1?1.05:x,.29,-2.03,x>1?.62:1.60,.95,.12).userData.viewPart='culvert-wall'}
  break
 case 'curtain':
  for(const x of [-1.45,1.45]){block('wood',x,.76,-.50,1.19,.10,.54);post(x-.63,-.42,1.84)}
  break
 case 'domino':
  block('oak',.67,1.62,-.75,1.44,.12,1.85);block('wood',.68,1.23,.15,1.40,.72,.09)
  for(const x of [.04,1.29])post(x,-1.56,1.59)
  break
 case 'tracer':
  block('oak',1.61,.75,.42,2.45,.11,.52)
  for(const x of [.58,2.64])ring(p,'brass',x,.82,.44,.19,.025).rotation.x=Math.PI/2
  for(const z of [-.94,-2.34]){block('porcelain',.23,1.16,z+.24,1.78,.67,.10);block('steel',1.55,.84,z,.36,.12,.55)}
  break
 }
}
