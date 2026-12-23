// Fixed task equipment on the operator side of the sight barrier.
// The station receives only its semantic ID. No dimensions, markings or
// material colors depend on the latent, sensor schedule or selected seed.
import {T,group,box,cyl,oval,bar,pipe,ring,mat} from './kit'

function dial(p,x,y,z,r){
 const face=cyl(p,'porcelain',x,y,z,r,.05);face.rotation.x=Math.PI/2
 ring(p,'brass',x,y,z+.023,r,.014)
 for(let i=0;i<9;i++){
  const a=-2.2+i*.48
  const tick=box(p,'iron',x+Math.sin(a)*r*.79,y+Math.cos(a)*r*.79,z+.029,.009,r*.17,.008);tick.rotation.z=-a
 }
 const needle=box(p,'red',x-.03,y+.045,z+.037,.012,r*.73,.01);needle.rotation.z=.48
}
function handwheel(p,x,y,z,r){
 ring(p,'orange',x,y,z,r,.023)
 for(let i=0;i<3;i++){
  const a=i*2*Math.PI/3
  bar(p,'steel',[x,y,z-.02],[x+r*Math.cos(a),y+r*Math.sin(a),z],.015)
 }
}
function bowl(p,x,y,z,r){
 const section=[[.35,0],[.52,.06],[.77,.34],[1,.71],[.96,.75],[.90,.70],[.72,.38],[.48,.13],[.27,.1]].map(([x,y])=>new T.Vector2(x*r,y*r))
 const mesh=new T.Mesh(new T.LatheGeometry(section,48),mat('porcelain'))
 mesh.position.set(x,y,z);mesh.castShadow=mesh.receiveShadow=true;p.add(mesh)
}
function rail(p,y,space){
 bar(p,'steel',[-space,y,.19],[space,y,.19],.028)
 for(const x of [-space,space])bar(p,'brass',[x,y,.10],[x,y,.19],.031)
}

export function furnishStation(p,id){
 const top=.97
 if(id==='oven'){
  box(p,'oak',-.29,top+.033,.44,.94,.06,.50,.025)
  bowl(p,-.40,top+.07,.43,.25)
  for(let i=0;i<4;i++)cyl(p,'milk',.64,top+i*.034,.52,.23,.031)
  rail(p,1.52,.70)
  for(const x of [.03,.28,.52]){
   bar(p,'brass',[x,1.52,.20],[x,1.24,.20],.016)
   oval(p,'wood',x,1.23,.20,.048,.075,.025)
  }
  box(p,'linen',-.82,1.34,.205,.24,.34,.045,.012)
 }else if(id==='conveyor'||id==='rotary'){
  const industrial=id==='rotary'
  box(p,'iron',-.32,top+.08,.49,.85,.16,.50,.035)
  for(const x of [-.57,-.12]){
   cyl(p,'rubber',x,top+.18,.49,.087,.060)
   bar(p,'steel',[x,top+.18,.50],[x,top+.43,.42],.030)
   oval(p,industrial?'brass':'orange',x,top+.44,.42,.064,.065,.065)
  }
  box(p,'teal',.70,1.42,.14,.75,.53,.09,.035)
  if(industrial){dial(p,.70,1.42,.205,.18)
    cyl(p,'steel',.50,top+.07,.58,.12,.14,.12,6);cyl(p,'brass',.84,top+.10,.55,.09,.20,.09,6)
  }else{
   for(let i=0;i<5;i++)box(p,'steel',.45+i*.12,1.41,.208,.052,.26,.035)
   pipe(p,'brass',[[.62,1.14,.17],[.62,1.06,.19],[.94,1.06,.24],[.94,.98,.35]],.020)
  }
 }else if(id==='train'||id==='fire'){
  const fire=id==='fire';box(p,'oak',-.40,1.41,.16,1.05,.54,.07,.018)
  box(p,'porcelain',-.40,1.41,.204,.94,.46,.025)
  const paths=fire?[[[-.78,1.29],[-.49,1.29],[-.49,1.50],[-.14,1.50]],
   [[-.77,1.51],[-.60,1.51],[-.60,1.38],[-.06,1.38]]]:
   [[[-.79,1.31],[-.53,1.31],[-.34,1.50],[-.03,1.50]],[[-.77,1.52],[-.59,1.52],[-.36,1.29],[-.06,1.29]]]
  paths.forEach((line,j)=>{for(let i=1;i<line.length;i++)bar(p,j?'clay':'teal',[...line[i-1],.222],[...line[i],.222],.014)})
  for(const x of [.42,.78]){box(p,'iron',x,top+.13,.49,.23,.24,.25,.029)
   if(fire){cyl(p,'orange',x,top+.30,.49,.056,.12)}else dial(p,x,top+.14,.64,.075)}
 }else if(id==='dock'){
  for(const x of [-.68,.67]){
   box(p,'iron',x,top+.035,.5,.32,.07,.20,.02)
   cyl(p,'steel',x,top+.13,.50,.066,.18)
   bar(p,'steel',[x-.17,top+.22,.50],[x+.17,top+.22,.50],.045)
  }
  for(let i=0;i<5;i++){const coil=ring(p,'linen',-.04,top+.024+i*.030,.48,.18-i*.009,.024);coil.rotation.x=Math.PI/2}
  pipe(p,'linen',[[-.05,top+.16,.31],[.19,top+.06,.34],[.39,top+.03,.57],[.65,top+.09,.54]],.023)
  ring(p,'orange',.50,1.45,.16,.22,.052)
  for(const dx of [-1,1])box(p,'milk',.50+dx*.212,1.45,.18,.083,.11,.061,.012)
 }else if(id==='green'){
  pipe(p,'steel',[[-.85,1.14,.20],[-.75,1.34,.20],[-.24,1.34,.20],[.34,1.34,.20],[.78,1.34,.20],[.89,1.13,.20]],.049)
  for(const x of [-.49,.56]){
   cyl(p,'brass',x,1.38,.23,.105,.15)
   handwheel(p,x,1.4,.34,.16)
  }
  bowl(p,-.16,top+.005,.59,.19)
 }else if(id==='wheel'){
  const booth=group(p,-.33,top,.55)
  box(booth,'teal',0,.13,0,.57,.26,.34,.05)
  const roll=cyl(booth,'oak',0,.28,0,.135,.30);roll.rotation.z=Math.PI/2
  box(booth,'porcelain',.09,.27,.15,.13,.025,.18)
  for(const x of [.46,.74,.99]){cyl(p,'brass',x,top+.026,.52,.075,.05);ring(p,'steel',x,1.47,.14,.075,.018)}
 }else if(id==='clean'){
  for(const [x,h,m] of [[-.62,.32,'lake'],[-.32,.23,'milk']]){
   box(p,m,x,top+h/2,.49,.17,h,.15,.04);cyl(p,'steel',x,top+h+.035,.49,.048,.067)
   box(p,'rubber',x+.04,top+h+.081,.49,.13,.032,.041,.008)
  }
  for(let i=0;i<3;i++)box(p,i===2?'linen':'teal',.55,top+.026+i*.049,.52,.49,.053,.36,.022)
 }else if(id==='ball'){
  box(p,'iron',-.32,top+.06,.51,.87,.12,.36,.02)
  for(const z of [.40,.59])bar(p,'steel',[-.78,top+.16,z],[.13,top+.16,z],.024)
  for(const x of [-.60,-.36,-.12])oval(p,x===-.36?'lake':'brass',x,top+.23,.50,.087,.087,.087)
  dial(p,.67,1.41,.17,.18)
 }
}
