import {T,group,box,cyl,bar,oval,pipe,ring,plate,pot,crate,bench,mat} from './kit'
import {floor,wall} from './sets'
function posts(p,x,z,n,gap,h=1.06){
 for(let i=0;i<n;i++){cyl(p,'iron',x+i*gap,h/2,z,.054,h);cyl(p,'steel',x+i*gap,.035,z,.15,.07)}
 for(const y of [h,h*.47])bar(p,'steel',[x,y,z],[x+(n-1)*gap,y,z],.037)
}
function seat(p,x,z,w=2.3){
 for(const dx of [-w*.35,w*.35])box(p,'iron',x+dx,.35,z,.090,.70,.57)
 for(let i=0;i<3;i++)box(p,'oak',x,.72,z-.26+i*.20,w,.095,.165,.028)
 for(let i=0;i<2;i++)box(p,'oak',x,.96+i*.2,z-.33,w,.16,.08,.028)
}
function tracks(p,z){
 for(const dz of [-.47,.47])box(p,'steel',0,.21,z+dz,11.7,.12,.09)
 for(let i=0;i<27;i++)box(p,'wood',-5.7+i*.441,.086,z,.16,.13,1.38)
}
function train(p,d,level){
 floor(p,'concrete')
 const z=-.85;tracks(p,z);if(level===2)tracks(p,-2.72)
 box(p,'concrete',0,.28,1.88,11.95,.56,2.65);box(p,'orange',0,.575,.59,11.73,.035,.15)
 for(let i=0;i<29;i++)for(let j=0;j<2;j++)cyl(p,'brass',-5.52+i*.39,.595,.88+j*.13,.035,.023)
 const roof=group(p,1.58,0,2.84)
 for(const x of [-2.32,.05,2.43]){
 box(roof,'teal',x,1.70,0,.16,2.30,.16)
 for(const a of [-.82,.82])bar(roof,'brass',[x,2.28,0],[x+a,2.88,0],.05)
 }
 box(roof,'teal',0,2.94,0,5.73,.15,1.29,.05);box(roof,'lit',0,2.84,.34,4.94,.045,.09)
 seat(roof,0,.01,3.28);plate(roof,'NORTH QUAY','PLATFORMS  1   2',0,2.39,.12,2.0)
 for(let j=0;j<7;j++){
  const x=-5.1+j*1.68,h=1.8+(j*7%5)*.38
  box(p,j%2?'teal':'concrete',x,h/2,-3.72,1.44,h,.39)
  for(let a=0;a<3;a++)for(let b=0;b<3;b++)box(p,'steel',x-.45+a*.44,.46+b*.44,-3.50,.25,.25,.04)
 }
 // Masonry portal follows the bore; the arch has a true open cross section.
 const end=group(p,-1.22,0,z);end.rotation.y=-Math.PI/2
 for(const dx of [-1.12,1.12])box(end,'concrete',dx,.76,0,.3,1.52,1.70)
 for(let j=0;j<17;j++){const a=Math.PI*j/16
 const block=box(end,j%3?'concrete':'porcelain',1.12*Math.cos(a),1.5+1.12*Math.sin(a),0,.27,.34,1.70)
 block.rotation.z=a-Math.PI/2}
 const car=group(d,0,.24,z)
 for(const xx of [-1.22,1.22])for(const dz of [-.39,.39]){const wh=cyl(car,'rubber',xx,.21,dz,.22,.12);wh.rotation.x=Math.PI/2}
 box(car,'teal',0,.70,0,3.65,.67,1.13,.18);box(car,'porcelain',0,1.14,0,3.53,.65,1.10,.22)
 box(car,'orange',0,.76,.57,3.35,.085,.028)
 for(let i=0;i<7;i++)box(car,'marine',-1.38+i*.45,1.17,.538,.34,.37,.06,.046)
 box(car,'steel',0,1.50,0,1.89,.11,.69,.03)
 for(const dx of [-1.56,1.56])oval(car,'lit',dx,.72,.54,.082,.067,.025)
 const indicator=group(d,3.63,1.31,1.0)
 cyl(p,'teal',3.63,.67,1,.08,1.34);box(indicator,'orange',0,0,0,.64,.09,.09)
 car.userData.evidence=true;indicator.userData.evidence=level===2
 return s=>{car.position.x=-3.81+Math.min(s.u,1.55)*5;indicator.rotation.y=level===2?(s.secondary-.5)*2.4:0}
}
function rotary(p,d,level){
 floor(p,'concrete');wall(p,'teal',3.5)
 for(const x of [-3.56,.07,3.70]){
 bench(p,x,-2.96,3.15,'wood');box(p,'iron',x,2.08,-3.72,3.06,1.48,.075)
 for(let j=0;j<6;j++){const dx=x-1.13+j*.44
 bar(p,'steel',[dx,1.77,-3.59],[dx,2.33,-3.59],.040);ring(p,'brass',dx,2.36,-3.59,.087,.028)}
 }
 const g=group(p,.34,0,.14)
 cyl(g,'teal',0,.45,0,1.84,.9);cyl(g,'iron',0,.92,0,1.75,.16)
 cyl(g,'steel',0,1.04,0,1.86,.12)
 const disk=group(d,.34,1.13,.14)
 cyl(disk,'iron',0,0,0,1.74,.17);cyl(disk,'lake',0,.13,0,.48,.20)
 for(let i=0;i<8;i++){
 const a=i*Math.PI/4,x=1.32*Math.cos(a),z=1.32*Math.sin(a)
 cyl(disk,'rubber',x,.13,z,.26,.13);cyl(disk,i?'steel':'orange',x,.27,z,.17,.18,.16,6)
 for(const dr of [-.18,.18])cyl(disk,'brass',x+dr,.19,z,.046,.063)
 }
 for(const x of [-1.95,1.95]){box(g,'teal',x,1.22,-.83,.31,2.44,.47,.055);box(g,'steel',x,2.18,.03,.29,.20,1.84)}
 box(g,'teal',0,2.42,-.73,4.26,.36,.47,.065)
 const heads=[]
 for(const x of level===2?[-1.08,1.08]:[1.08]){cyl(g,'iron',x,2.18,-.56,.22,.63)
 const rod=cyl(d,'brass',x+.34,1.77,-.42,.11,.51);heads.push(rod)}
 for(let i=0;i<7;i++){const a=Math.PI*(.95+i*.13)
 box(g,'teal',1.79*Math.cos(a),1.47,1.79*Math.sin(a),.67,.67,.16).rotation.y=Math.PI/2-a}
 plate(p,'INDEX PRESS','TOOLING  /  08',.03,3.07,-3.80,2.89)
 const spindle=group(d,2.94,1.12,.49);cyl(spindle,'steel',0,0,0,.45,.20)
 box(spindle,'orange',.19,.12,0,.34,.09,.12)
 disk.userData.evidence=true;spindle.userData.evidence=level===2
 return s=>{disk.rotation.y=s.u*2*Math.PI;spindle.rotation.y=level===2?s.secondary*Math.PI*2:0;heads.forEach((o,i)=>o.position.y=1.79-(s.engaged&&i===Math.min(s.choice,heads.length-1)?.30:0))}
}
function greenhouse(p,d,level){
 floor(p,'concrete')
 for(let i=0;i<6;i++){
 const x=-5.5+i*2.17
 for(const z of [-3.48,3.34]){box(p,'teal',x,1.65,z,.093,3.30,.093)
 bar(p,'steel',[x,3.30,z],[x,4.37,-.05],.051)}
 if(i!==5){box(p,'glass',x+1.07,1.65,-3.48,2.02,3.16,.045)
 const pane=box(p,'glass',x+1.07,3.81,-1.77,2.02,.038,3.46);pane.rotation.x=-.305}
 }
 for(const z of [-3.48,-.05,3.34])box(p,'teal',0,z===-.05?4.37:3.30,z,11.31,.09,.10)
 for(const z of [-1.79,1.09]){bench(p,.45,z,7.68,'iron',.67)
 for(let i=0;i<10;i++){
  box(p,'clay',-2.86+i*.73,.80,z,.68,.21,.92,.035)
  pot(p,-2.86+i*.73,.88,z,i%3?.81:1)
 }
 pipe(p,'steel',[[-3.32,.84,z-.52],[-3.32,2.26,z-.52],[3.98,2.26,z-.52],[3.98,.83,z-.52]],.047)
 for(let i=0;i<6;i++){const x=-2.64+i*1.18;cyl(p,'brass',x,2.13,z-.48,.045,.22);cyl(p,'lake',x,2.01,z-.48,.085,.065)}
 }
 cyl(p,'teal',4.77,.86,-2.17,.68,1.72);oval(p,'steel',4.77,1.74,-2.17,.68,.22,.68)
 pipe(p,'brass',[[4.77,1.81,-2.17],[4.77,2.19,-2.17],[4.01,2.26,-2.27]],.078)
 const gauges=[]
 for(const x of level===2?[.2,2.05]:[.2]){
 box(p,'teal',x,.77,2.27,.53,1.54,.25,.044);const face=cyl(p,'milk',x,1.40,2.46,.28,.07);face.rotation.x=Math.PI/2
 const needle=group(d,x,1.40,2.52);box(needle,'red',0,.107,0,.032,.231,.035);gauges.push(needle)
 ring(p,'orange',x,.87,2.47,.16,.035)
 }
 plate(p,'NURSERY','DRIP IRRIGATION',3.33,2.78,-3.40,2.31)
 gauges.forEach(g=>g.userData.evidence=true)
 return s=>gauges.forEach((g,i)=>g.rotation.z=1.2-(i?s.secondary:s.u)*2.4)
}
function wheel(p,d,level){
 floor(p,'concrete')
 const cx=.48,cy=3.03,z=-.64,r=2.47
 for(const dz of [-.66,.66])for(const dx of [-1.65,1.65]){
 box(p,'teal',cx+dx,.12,z+dz,.61,.24,.62,.045)
 bar(p,'teal',[cx+dx,.23,z+dz],[cx,cy,z+dz*.48],.119)
 }
 const rim=group(d,cx,cy,z)
 for(const dz of [-.22,.22]){ring(rim,'lake',0,0,dz,r,.082);ring(rim,'porcelain',0,0,dz,r-.20,.037)}
 const cabins=[]
 for(let i=0;i<10;i++){
 const a=Math.PI*2*i/10,x=r*Math.cos(a),y=r*Math.sin(a)
 for(const dz of [-.22,.22])bar(rim,'porcelain',[0,0,-dz],[x,y,dz],.042)
 const g=group(rim,x,y,0);cabins.push(g)
 for(const dx of [-.20,.20])bar(g,'iron',[0,0,0],[dx,-.30,.06],.034)
 box(g,i===0?'orange':i===2?'lake':i%2?'teal':'clay',0,-.56,0,.69,.41,.59,.11)
 box(g,'porcelain',0,-.28,0,.68,.095,.57,.055)
 for(const x of [-.27,.27])bar(g,'brass',[x,-.32,.24],[x,-.52,.24],.025)
 }
 const hub=cyl(rim,'brass',0,0,.26,.26,.18);hub.rotation.x=Math.PI/2
 for(const x of [-2.57,2.80]){cyl(p,'teal',x,1.37,2.16,.075,2.74);oval(p,'lit',x,2.79,2.16,.16,.20,.16)}
 posts(p,-2.48,1.80,5,1.10);posts(p,-2.48,2.57,5,1.10)
 const booth=group(p,3.81,0,-1.33);box(booth,'clay',0,.71,0,1.47,1.42,1.45,.09)
 for(const x of [-.65,.65])for(const zz of [-.62,.62])bar(booth,'brass',[x,1.40,zz],[x,2.15,zz],.046)
 box(booth,'teal',0,2.18,0,1.73,.16,1.70,.06);plate(booth,'TICKETS','RIVER FAIR',0,.95,.75,1.14)
 seat(p,3.41,2.25,1.90);pot(p,4.67,0,1.37,1.16)
 const turn=group(d,-1.65,.85,2.12);cyl(p,'teal',-1.65,.42,2.12,.13,.84)
 for(let j=0;j<3;j++){const a=j*2.09;bar(turn,'brass',[0,0,0],[.47*Math.cos(a),-.12,.47*Math.sin(a)],.033)}
 cabins[0].userData.evidence=true;cabins[2].userData.evidence=level===2;turn.userData.evidence=level===2
 return s=>{rim.rotation.z=s.u*Math.PI*2-Math.PI*.24;cabins.forEach(g=>g.rotation.z=-rim.rotation.z);turn.rotation.y=level===2?s.secondary*3.14:0}
}
function clean(p,d,level){
 floor(p,'oak');wall(p,'porcelain',3.53)
 // Broad daylight window with a sill, mullions and stacked linen curtains.
 box(p,'lake',-1.93,2.0,-3.79,3.47,2.04,.08)
 for(const x of [-3.7,-2.49,-1.34,-.18])box(p,'milk',x,2.0,-3.71,.085,2.19,.09)
 for(const y of [.96,2.43,3.04])box(p,'milk',-1.93,y,-3.71,3.58,.085,.10)
 for(let j=0;j<5;j++)for(const x of [-3.97,-.01])cyl(p,'linen',x+j*.074,1.91,-3.56,.079,2.48)
 const sofa=group(p,.16,0,-2.12)
 box(sofa,'wood',0,.29,0,3.75,.37,1.39,.10)
 box(sofa,'linen',0,.90,-.49,3.65,1.14,.37,.18)
 for(const x of [-1.77,1.77])box(sofa,'sage',x,.71,0,.33,.79,1.36,.12)
 for(const x of [-1.07,0,1.07]){box(sofa,'linen',x,.57,.11,.99,.33,1.03,.13)
 box(sofa,'linen',x,1.00,-.31,1.02,.78,.29,.14)}
 for(const x of [-1.22,1.23]){const c=box(sofa,x<0?'teal':'clay',x,.94,.05,.57,.55,.18,.10);c.rotation.z=x*.15}
 const rug=box(p,'linen',.45,.021,.78,5.1,.042,2.92,.045)
 for(let i=0;i<31;i++)for(const dz of [-1.48,1.48])box(p,'porcelain',-1.98+i*.16,.023,.78+dz,.039,.035,.15)
 for(const z of [-.50,2.05])box(p,'teal',.45,.048,z,4.84,.012,.042)
 const table=group(p,.57,0,.49)
 for(const dx of [-.94,.94])for(const dz of [-.44,.44])bar(table,'wood',[dx,.04,dz],[dx*.87,.66,dz*.84],.071)
 box(table,'oak',0,.72,0,2.39,.14,1.28,.13);pot(table,.65,.80,-.13,.49)
 for(let i=0;i<2;i++)box(table,i?'teal':'clay',-.51,.83+i*.068,.07,.67,.065,.43,.016)
 const shelf=group(p,3.92,0,-3.26)
 for(const x of [-1.2,1.2])box(shelf,'wood',x,1.55,0,.13,3.10,.85)
 for(const y of [.19,1.09,1.97,2.93]){
 box(shelf,'oak',0,y,0,2.5,.11,.87)
 if(y<2.92)for(let j=0;j<7;j++)box(shelf,['marine','porcelain','clay','lake'][j%4],-.99+j*.21,y+.33,0,.17,.48+(j%3)*.11,.50)
 }
 pot(p,4.33,0,.97,1.55);cyl(p,'iron',-2.21,.065,-2.43,.31,.13);bar(p,'brass',[-2.21,.13,-2.43],[-2.21,1.96,-2.43],.038)
 cyl(p,'porcelain',-2.21,1.98,-2.43,.42,.47,.25)
 const bots=[]
 for(let i=0;i<level;i++){const g=group(d);cyl(g,'rubber',0,.12,0,.35,.17);cyl(g,i?'lake':'milk',0,.23,0,.34,.14)
 cyl(g,'teal',.09,.32,0,.13,.07);box(g,'orange',0,.20,.325,.18,.049,.032);bots.push(g)}
 const cart=group(d,-2.71,0,1.93)
 for(const x of [-.31,.31])for(const z of [-.23,.23]){const wh=cyl(cart,'rubber',x,.11,z,.11,.085);wh.rotation.z=Math.PI/2}
 box(cart,'wood',0,.23,0,.83,.13,.65,.04);box(cart,'card',0,.48,0,.62,.40,.48,.025)
 bar(cart,'iron',[-.33,.27,-.25],[-.33,.83,-.34],.033);bar(cart,'iron',[.33,.27,-.25],[.33,.83,-.34],.033)
 bar(cart,'iron',[-.33,.83,-.34],[.33,.83,-.34],.036)
 bots.forEach(g=>g.userData.evidence=true)
 return s=>{if(s.engaged){cart.position.x=-1.82+4.82*(s.choice?.65:.35);cart.position.z=2.04-2.46*s.progress}else cart.position.set(-2.71,0,1.93)
 bots.forEach((g,i)=>{const u=i?s.secondary:s.u;g.position.set(-1.82+4.82*u,0,i?1.64:-.03)})}
}
function fire(p,d,level,w){
 floor(p,'concrete');wall(p,'teal',2.72)
 const grid=w.fire.layout,dx=10.50/grid[0].length,dz=6.35/grid.length
 const coord=(x,z)=>[(x-(grid[0].length-1)/2)*dx,(z-(grid.length-1)/2)*dz]
 // The route markings and fire cells share the native layout's transform.
 for(let z=0;z<grid.length;z++)for(let x=0;x<grid[z].length;x++){
   const [xx,zz]=coord(x,z),tile=grid[z][x]
   if(tile!=='WALL'){
    box(p,'porcelain',xx,.055,zz,dx-.014,.11,dz-.014)
    if(tile.startsWith('EXIT')){for(const side of [-1,1])box(p,'teal',xx+side*dx*.43,.78,zz,.08,1.56,.16)
    box(p,'lake',xx,1.57,zz,dx+.08,.17,.18);plate(p,tile==='EXIT_A'?'EXIT A':'EXIT B','STAIRS',xx,1.59,zz+.105,.74)}
    if(grid[z-1]?.[x]==='WALL'){
      box(p,'iron',xx,.19,zz-dz/2,dx,.32,.10)
      box(p,'glass',xx,.61,zz-dz/2,dx-.05,.67,.045)
    }
   }
 }
 for(const x of [-3.55,3.32]){
   bench(p,x,-2.91,2.52,'wood',.77)
   const mon=group(p,x,.77,-2.99);box(mon,'iron',0,.23,0,.10,.46,.10)
   box(mon,'rubber',0,.53,0,.86,.53,.075,.035);box(mon,'lake',0,.53,.044,.76,.43,.025)
   cyl(p,'iron',x,.36,-2.08,.095,.59);box(p,'linen',x,.68,-2.08,.59,.13,.51,.06)
   for(let j=0;j<5;j++)box(p,'steel',x-.52+j*.23,2.16,-3.79,.17,.47,.06)
 }
 plate(p,'EVACUATION','OFFICE  /  STAIR CORE',0,2.34,-3.79,2.79)
 // A furnished records office flanks the protected egress routes.
 for(const [x,z] of [[-4.47,1.86],[3.89,2.33]]){
  const cabinet=group(p,x,0,z);cabinet.rotation.y=x>0?-.40:.22
  box(cabinet,'steel',0,.69,0,1.00,1.38,.75,.035)
  for(let j=0;j<3;j++){
   box(cabinet,'teal',0,.26+j*.42,.39,.90,.36,.05,.015)
   box(cabinet,'porcelain',-.20,.30+j*.42,.425,.24,.080,.013)
   bar(cabinet,'steel',[.02,.29+j*.42,.46],[.24,.29+j*.42,.46],.024)
  }
  for(let j=0;j<4;j++)box(cabinet,j%2?'clay':'oak',.28-j*.18,1.61,0,.12,.45,.39,.012)
 }
 for(const x of [-2.95,2.95]){
  box(p,'iron',x,1.16,.30,.075,2.32,.075)
  box(p,'iron',x+1.22,1.16,.30,.075,2.32,.075)
  box(p,'glass',x+.61,1.14,.30,1.16,2.18,.049)
  box(p,'steel',x+.61,2.30,.30,1.29,.075,.083)
  for(let j=0;j<2;j++)box(p,'porcelain',x+.61,.99+j*.11,.34,1.16,.035,.018)
 }
 for(const x of [-2.5,2.5]){box(p,'iron',x,2.44,-3.46,.92,.23,.38,.04)
  for(const dx of [-.28,.28])oval(p,'lit',x+dx,2.44,-3.24,.12,.083,.055)}
 const ext=group(p,4.98,0,-2.07);cyl(ext,'red',0,.48,0,.15,.69);oval(ext,'red',0,.83,0,.15,.09,.15)
 box(ext,'brass',0,.96,0,.27,.065,.10);pipe(ext,'rubber',[[.05,.91,0],[.23,.83,0],[.21,.36,.04]],.027)
 pot(p,-3.33,0,2.57,.96)
 const embers=new Map()
 for(let z=0;z<grid.length;z++)for(let x=0;x<grid[z].length;x++){
  if(grid[z][x]==='WALL')continue
  const [xx,zz]=coord(x,z),g=group(d,xx,.115,zz)
  for(let j=0;j<3;j++)oval(g,j?'orange':'clay',(j-1)*.11,.19+j*.055,0,.12,.26-j*.04,.12)
  for(let j=0;j<3;j++)oval(g,j%2?'iron':'concrete',.03+j*.066,.58+j*.21,-j*.06,.21+j*.044,.25,.18+j*.05)
  embers.set(x+','+z,g)
 }
 return s=>{const burning=new Set(s.cells.map(a=>a.join(',')));for(const [key,g] of embers)g.scale.setScalar(burning.has(key)?1:0)}
}
function ball(p,d,level){
 floor(p,'concrete');wall(p,'porcelain',3.47)
 for(const x of [-3.31,0,3.31]){
 bench(p,x,-3.0,2.98,'teal',.86)
 for(let j=0;j<3;j++){const xx=x-.81+j*.72
 cyl(p,'steel',xx,1.02,-3,.22,.16);cyl(p,'glass',xx,1.28,-3,.17,.43);cyl(p,'lake',xx,1.14,-3,.16,.15);cyl(p,'brass',xx,1.52,-3,.10,.07)}
 }
 plate(p,'KINETICS LAB','IMPACT  /  TRANSFER',.17,2.81,-3.79,3.27)
 const path=(q,side)=>[-3.59+7.21*q,1.61-.40*Math.min(1,q/.37),-.20+(q>.63?(side?1:-1)*1.44*(q-.63)/.37:0)]
 for(const side of [0,1]){
 const pts=[0,.16,.37,.62,.76,1].map(q=>path(q,side));for(const offset of [-.13,.13]){
 pipe(p,'steel',pts.map(([x,y,z])=>[x,y,z+offset]),.047)}
 for(const q of [.06,.36,.60,.94]){
 const [x,y,z]=path(q,side);box(p,'teal',x,y*.5,z,.14,y,.35);box(p,'steel',x,.08,z,.54,.15,.58,.04)}
 }
 for(const dx of [-.67,.99])for(const dz of [-.71,.32])box(p,'iron',dx,1.43,dz,.095,.97,.095)
 box(p,'teal',.16,1.98,-.2,1.95,.12,1.29,.05);box(p,'teal',.16,1.54,.35,1.78,.77,.09,.04)
 plate(p,'IMPACT','TEST CHAMBER',.16,1.64,.41,1.48)
 // Two benchtop instruments have independent stands, leads and mechanical controls.
 for(const x of [-3.26,2.91]){
   const scope=group(p,x,.96,-2.85)
   box(scope,'porcelain',0,.40,0,1.07,.79,.55,.08)
   box(scope,'marine',-.12,.41,.285,.60,.48,.05,.045)
   for(let j=0;j<3;j++){const knob=cyl(scope,j===0?'orange':'iron',.33,.25+j*.16,.32,.055,.065);knob.rotation.x=Math.PI/2}
   for(let j=0;j<10;j++)box(scope,'lake',-.36+j*.054,.40+.09*Math.sin(j*1.22),.319,.051,.018,.012)
   pipe(scope,'rubber',[[.30,.11,.27],[.49,-.06,.52],[.79,-.09,.50],[.91,.07,.14]],.022)
 }
 for(const zz of [-.82,.63]){
   bar(p,'steel',[-3.72,.70,zz],[3.39,.70,zz],.047)
   for(const x of [-3.45,-1.02,1.37,3.14])bar(p,'teal',[x,.11,zz],[x+.53,.70,zz],.043)
 }
 const stool=group(p,2.70,0,2.56);cyl(stool,'clay',0,.66,0,.34,.11)
 for(let j=0;j<3;j++){const a=j*2.094;bar(stool,'steel',[.28*Math.cos(a),.01,.28*Math.sin(a)],[.19*Math.cos(a),.63,.19*Math.sin(a)],.031)}
 const map=group(p,-2.93,1.87,-3.77)
 box(map,'oak',0,0,0,2.02,1.03,.081);box(map,'milk',0,0,.05,1.90,.90,.025)
 for(let j=0;j<10;j++)box(map,'teal',-.83+j*.18,-.18+.004*j*j,.077,.16,.035,.016)
 const spheres=[oval(d,'orange',0,0,0,.17,.17,.17),oval(d,'lake',0,0,0,.17,.17,.17)]
 const cart=group(d,3.78,.59,0);box(cart,'iron',0,0,0,.83,.18,.93,.06)
 for(const zz of [-.43,.43])box(cart,'lake',0,.20,zz,.83,.30,.10,.035)
 for(const xx of [-.38,.38])box(cart,'lake',xx,.20,0,.10,.30,.79,.04)
 bar(p,'steel',[3.80,.48,-1.75],[3.80,.48,1.75],.09);for(const zz of [-1.65,1.65])box(p,'teal',3.8,.25,zz,.65,.50,.22)
 spheres[0].userData.evidence=true;spheres[1].userData.evidence=level===2
 return s=>{const a=path(Math.min(1,s.u),s.branch),b=path(s.secondary,0)
 spheres[0].position.set(a[0],a[1]+.14,a[2]);spheres[1].position.set(b[0],b[1]+.14,b[2])
 spheres[1].scale.setScalar(level===2?.17:0);cart.position.z=(s.choice?1:-1)*1.44*s.progress}
}
export const otherSets={train,rotary,green:greenhouse,wheel,clean,fire,ball}
