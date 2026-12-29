import {T,group as G,box as B,bar as L,oval as O,cyl as C,ring as R,pipe,crate,pot,robot,lighting,bake,mat,plate} from '../assets/kit'
import {floor,oven,wall} from '../assets/sets'
import {architecture} from '../batches/completion/architecture'
import {counter,basin,rim,vessel,rack,rail,screen,chute,gear,glazed,awning,tree,walkway,footing} from '../batches/completion/fittings'
import {galleryView} from '../style-review/range'
import {views} from '../panorama-review/scene'
const pi=Math.PI,cl=x=>Math.max(0,Math.min(1,x)),colors=['#e67b38','#197fa3','#8a599d'],sides=[-1,1]
const families={2:'milk',3:'coffee',5:'ice',9:'lift',15:'rail',19:'lock',22:'press',23:'forge',24:'arms',25:'gear',26:'orchard',28:'shade',29:'spray',33:'swing',34:'pinball',37:'bath',38:'laundry',40:'feeder',42:'smoke',43:'garage',44:'collapse',45:'power',47:'pendulum',48:'coaster',49:'fluid',51:'queue'}
function vehicle(g,m,type){
 const train=type===11||type===15,fork=type===7,w=train?1.87:1.06
 B(g,m,0,.31,0,w,.34,.67,.07);B(g,'iron',0,.15,0,w,.1,.68,.02)
 for(const x of [-.32,.32])for(const z of [-.33,.33]){C(g,'rubber',x*w,.15,z,.15,.1).rotation.x=pi/2;C(g,'steel',x*w,.15,z*1.16,.071,.018).rotation.x=pi/2}
 B(g,'marine',fork?-.15:0,.66,0,w*(train?.94:.67),.45,.58,.05)
 B(g,'porcelain',fork?-.15:0,.9,0,w*(train?.97:.76),.12,.65,.04)
 for(let j=0;j<(train?5:2);j++)for(const z of [-.299,.299])B(g,'lake',(j-(train?2:.5))*.319-(fork?.15:0),.68,z,.27,.245,.02,.02)
 for(const z of [-.21,.21])B(g,'lit',w*.5,.33,z,.03,.093,.116)
 if(fork)for(const z of [-.19,.19]){B(g,'steel',.56,.67,z,.08,1.27,.072);B(g,'iron',.843,.127,z,.59,.066,.085)}
}
function boat(g,m){
 B(g,'teal',0,.19,0,1.19,.38,1.69,.17);B(g,'oak',0,.4,0,1.22,.1,1.7,.06)
 B(g,'porcelain',0,.685,-.24,.94,.51,.82,.066);B(g,'ink',0,.74,.167,.8,.204,.042)
 B(g,m,0,.98,-.24,1.06,.106,.94,.04)
 for(const x of sides)for(const z of [-.53,.45])R(g,'rubber',x*.6,.32,z,.143,.046).rotation.y=pi/2
}
function arrow(p,x,y,z,c){
 B(p,c,x,y,z,.065,.035,.44)
 for(const k of sides)B(p,c,x+.08*k,y,z+.15,.057,.04,.246).rotation.y=-k*.72
}
function background(f,s){
 const water=s>=16&&s<=20||s===35,plants=[26,28,29,30,38].includes(s),indoor=s<=5||[8,13,21,22,23,24,25,34,37,39,40,45,46,47,49,50,51,52].includes(s)
 floor(f,water?'water':indoor?'wood':'concrete',10.4,7.4)
 if(families[s]&&![34,42,43,44,45,47,48,49,51].includes(s))architecture(f,{family:families[s],site:String(s).padStart(2,'0'),l2:true})
 if(water){
  for(const x of sides){B(f,'wood',x*4.25,.12,0,1.9,.25,7.4)
   for(let j=0;j<19;j++)B(f,'oak',x*4.25,.254,-3.54+j*.39,1.85,.066,.37)
   for(let j=0;j<5;j++){C(f,'teal',x*3.4,.34,-3+j*1.45,.105,.73);C(f,'steel',x*3.4,.73,-3+j*1.45,.117,.073)}}
  B(f,'iron',0,.13,3.04,6.8,.26,1.34)
  for(let i=0;i<17;i++)B(f,'oak',(i-8)*.4,.27,3.04,.39,.06,1.27)
  for(let j=0;j<3;j++)crate(f,4.1,.29,j*.85-.56,.64)
  rail(f,0,-3.14,7.1,.72)
 }else if(plants){
  for(const x of [-4.5,-2.25,0,2.25,4.5]){
   footing(f,x,-3,3.05);L(f,'steel',[x,3,-3],[x,3.87,-1.9],.065)
   for(let j=0;j<3;j++)pot(f,x+.51*(j-1),.02,-2.32,.61)}
  glazed(f,0,-3.1,9,2.94);L(f,'steel',[-4.55,3,-3],[4.55,3,-3],.082)
 }else if(indoor){
  if(![2].includes(s)){
   wall(f,'teal',3.18)
   for(const x of [-3.3,0,3.3]){
    B(f,'oak',x,1.16,-3.19,3.24,.13,.91,.035);B(f,'iron',x,.57,-3.2,3.15,1.12,.78)
    for(const dx of [-1,0,1]){B(f,'sage',x+dx,.61,-2.79,.95,.93,.06,.03);L(f,'brass',[x+dx-.17,.91,-2.73],[x+dx+.17,.91,-2.73],.026)}
    if(s<6||s===40)pot(f,x,1.24,-3.13,.62);else crate(f,x,1.23,-3.14,.63)
    B(f,'lake',x,2.32,-3.76,2.92,1.29,.09)
    for(const dx of [-1.5,0,1.5])B(f,'steel',x+dx,2.32,-3.67,.06,1.42,.12)
   }
  }
  for(const x of sides){B(f,'teal',x*4.97,.69,0,.22,1.37,7.35);B(f,'oak',x*4.97,1.41,0,.31,.11,7.36)}
 }else{
  rail(f,0,-3.12,9.7,1.01)
  for(const x of [-4.33,4.33]){if([7,10,6,51].includes(s)){rack(f,x,-2.43,1.42);crate(f,x,.22,-2.42,.52)}else tree(f,x,-2.9,2.36)}
 }
 if(!water){
  const side=s%2?1:-1
  if(![11,12,15,7,41,42,43,44].includes(s)){
   counter(f,side*3.24,2.32,1.83,1.12,.78)
   if(s<6||[37,40,49,52].includes(s)){for(let i=-1;i<=1;i++)vessel(f,side*3.24+.44*i,.85,2.31,.145,.25)}
   else crate(f,side*3.22,.85,2.29,.51)
  }
  walkway(f,0,2.69,3.81,1.27,'teal')
 }
}
export function build(s,n){
 const scene=new T.Scene();lighting(scene);scene.children.forEach(o=>{if(o.shadow)o.shadow.mapSize.set(1024,1024)})
 const f=G(scene),g=G(scene),updates=[],targets=[]
 const water=s>=16&&s<=20||s===35
 const body=robot(scene,s===1?-1.26:0,s===1?1.56:2.79,s===1?.9:.87);body.rotation.y=pi;body.position.y=s===1?.05:water?.30:.035
 let eye=[s%2?-2.3:2.3,5.84,8.6],at=[0,.71,0],fov=39
 const rows=[6,7,8,11,12,15,22,29,33,41,42,43,44,46,48,51]
 if(rows.includes(s)){eye=[1.1,8.62,6.28];at=[0,.42,0];fov=41}
 if(s===1){
  const d=G(scene);oven(f,d,2);d.clear()
  const shell=f.children.find(o=>o.isGroup&&o.position.x===-.75&&o.position.z===-.32)
  if(n===3)shell.scale.x=1.31
  ;[eye,at,fov]=galleryView('01-L2',views.oven)
  for(let i=0;i<n;i++){
   const x=-.75+(n===2?[-.48,.46][i]:[-.8,.8,0][i])
   B(f,'steel',x,.679,-.09,n===3?.76:.91,.065,.99,.02)
   L(f,'brass',[x-.235,.724,.45],[x+.235,.724,.45],.032)
   const h=G(g,x,.715,-.09),m=mat('oak').clone()
   O(h,m,0,.19,0,n===3?.35:.396,.202,.412)
   for(const z of [-.15,.047,.22])O(h,'porcelain',0,.355-z*z*.55,z,.183,.019,.03).rotation.y=-.3
   targets.push(h)
   updates.push((w,j,t)=>{let u=w.frames[j][i];m.color.set('#fff0ca').lerp(new T.Color('#ad4b09'),cl(u*1.67));h.scale.y=w.p?1.43-u*2.4:.59+u*2.4})
  }
  for(let i=0;i<2;i++)B(f,i?'#cd7924':'#da9338',-.86+i*.24,1.55,.5,.205,.115,.034)
 }else{
  background(f,s)
  if([37,41,43].includes(s)){C(body,"steel",0,1.78,0,.047,1.34);B(body,"porcelain",0,2.45,0,.28,.14,.22)}
  if([31,32].includes(s)){eye=[1,4.43,9.86];at=[0,1.82,0];fov=40}
  if(s===49||s===52){eye=[.3,3.58,7.57];at=[0,1.58,-.05];fov=36}
  if(s===20){eye=[4.1,4.73,8.18];at=[0,1.13,0];fov=43}
  if(s===3){eye=[-3.2,4.83,7.35];at=[0,1.34,0];fov=41}
  if([21,25,34,50].includes(s)){eye=[.53,8.36,5.95];at=[0,.8,0];fov=39}
  if([2,4,5,23,40,49,52].includes(s))eye=[-.8,5.68,7.36]
  if(s===7||s===12||s===15){
   for(let side of sides){B(f,'concrete',side*4.83,.118,0,.68,.236,5.81)
    if(s===7){for(let j=0;j<4;j++)crate(f,side*4.83,.25,j*1.26-1.82,.54)}
    else{footing(f,side*4.83,1.94,2.39);B(f,'teal',side*4.83,2.12,1.94,.43,.92,.38);for(let l=0;l<3;l++)C(f,['red','brass','leaf'][l],side*4.83,2.4-.28*l,2.14,.105,.05).rotation.x=pi/2}
   }
  }
  if(s===3||s===32){C(f,'teal',0,.38,0,1.9,.76);C(f,'oak',0,.81,0,2.13,.14);rim(f,'brass',0,.9,0,1.95)
   C(f,'steel',0,1.55,0,.17,2.8)
   if(s===32){C(f,'teal',0,3.06,0,2.24,.21,.52);rim(f,'brass',0,2.95,0,2.2)}
  }
  if([2,4,5,21,23,24,25,34,40,47,49,50,52].includes(s))counter(f,0,-.18,6.75,2.81,.75,s===23?'iron':'oak')
  if([6,10,51].includes(s)){B(f,'teal',0,.36,1.87,1.54,.72,.83,.045);B(f,'rubber',0,.75,1.87,1.44,.09,.74);for(const x of [-.46,.46])arrow(f,x,.81,1.87,'porcelain')}
  if(s===31){
   for(const x of [-1.76,1.76])L(f,'teal',[x,0,-.66],[0,2.39,-.35],.126)
   R(f,'steel',0,2.39,-.28,1.95,.068);R(f,'teal',0,2.39,-.26,1.69,.07)
   C(f,'brass',0,2.39,-.23,.31,.42).rotation.x=pi/2
   const wheel=G(g,0,2.39,-.26)
   for(let j=0;j<12;j++)L(wheel,'iron',[0,0,0],[1.94*Math.cos(j*pi/6),1.94*Math.sin(j*pi/6),0],.032)
   updates.push((w,j)=>wheel.rotation.z=w.frames[j][0]*2*pi)
   B(f,'oak',0,.09,1.26,3.24,.16,1.01)
  }
  if(s===34||s===50){
   B(f,'teal',0,.862,-.18,6.29,.079,2.53,.05)
   for(const z of [-1.39,1.01])B(f,'steel',0,.966,z,6.26,.141,.06)
   for(const x of [-2.93,2.93])rim(f,'brass',x,.939,-.23,.242)
  }
  if(s===20)for(const z of [-1.31,1.12]){B(f,'marine',0,.22,z,6,.44,1.46,.18);B(f,'oak',0,.49,z,5.89,.12,1.38,.05)}
  for(let i=0;i<n;i++){
   const pos=i===2?0:i===0?-1:1,x=pos*(n===3?2.13:1.38),z=(i-(n-1)/2)*(n===3?1.52:1.95)-.22-(s===29?.48:0)
   const col=colors[i],h=G(g),m=mat('porcelain').clone()
   targets.push(h)
   const move=fn=>updates.push((w,j,t)=>fn(w.frames[j][i],w.a[i][2],t,w.p,w,j))
   const line=(x,y,z,w)=>B(f,'orange',x,y,z,w,.045,.045)
   switch(s){
   case 2:case 4:{
    const r=s===2?.605:.73
    B(f,'iron',x,.92,-.2,1.68,.16,1.71,.04);rim(f,'ink',x,1,-.2,r+.06,.055)
    C(f,'steel',x,1.08,-.2,r,.14)
    for(let l=0;l<22;l++){
     let a=(l/22)*2*pi;if(Math.cos(a)>.6)continue
     B(f,s===2?'steel':col,x+Math.sin(a)*r,1.43,-.2+Math.cos(a)*r,.21,.72,.045).rotation.y=a
    }
    rim(f,'steel',x,1.79,-.2,r,.042);rim(f,'brass',x,1.63,-.2,r,.021)
    for(const d of sides)L(f,'rubber',[x+d*r,1.54,-.2],[x+d*(r+.24),1.54,-.2],.07)
    C(f,col,x,.75,1.28,.135,.085).rotation.x=pi/2
    h.position.set(x,1.16,-.2);C(h,m,0,.24,0,r-.033,.48)
    for(let k=0;k<14;k++)O(h,m,.39*Math.sin(k*2),.49,.39*Math.cos(k*2),.1,.084,.109)
    if(s===4){const spoon=G(g,x,2.36,-.38);L(spoon,'steel',[0,0,0],[.38,.65,0],.042);O(spoon,'steel',0,0,0,.24,.096,.18);move((u,b,t,p)=>spoon.rotation.z=p&&t===2?-1.2:.16)}
    move((u,b,t,p)=>{h.scale.y=.24+1.05*cl(u);m.color.set(s===2?'#fff6db':'#f4c378').lerp(new T.Color(s===2?'#fff8d2':'#822002'),cl(u*1.18))})
    break}
   case 3:{
    const a=2*pi*i/n+.19,X=Math.sin(a)*1.45,Z=Math.cos(a)*1.45
    L(f,'teal',[0,2.44,0],[X,2.44,Z],.102);C(f,col,X,2.2,Z,.17,.45,.24)
    const tray=G(g);if(i<2){vessel(tray,0,.91,1.45*(i?-1:1),.31,.52);rim(tray,col,0,1.44,1.45*(i?-1:1),.31)}
    h.position.set(X,1.47,Z);const jet=C(h,'#6b3019',0,0,0,.074,1.05)
    const stem=C(h,'brass',0,.94,0,.086,.72);const piston=C(h,col,0,1.24,0,.172,.09)
    rim(f,col,X,2.61,Z,.169,.042);C(f,'steel',X,2.52,Z,.128,.21)
    move((u,b,t,p,w)=>{tray.rotation.y=.19+pi*(t*.25+w.a[0][2]*2);jet.scale.x=jet.scale.z=.65+cl(u);jet.scale.y=(p?[0,1,3,5].includes(t):t%2===0)?1:.12;jet.position.y=.51-jet.scale.y*.51;stem.position.y=.97+cl(u+.21)*.91;piston.position.y=stem.position.y+.36})
    break}
   case 5:{
    B(f,'teal',x,.91,0,1.61,.17,1.65,.07);rim(f,'steel',x,1,0,.48)
    C(f,'card',x,1.37,0,.115,.77,.406,12);for(let j=0;j<5;j++)rim(f,'oak',x,1.17+j*.134,0,.21+j*.048,.025)
    h.position.set(x,1.71,0);O(h,['#f59394','#f6deb0','#99ce9d'][i],0,.16,0,.51,.52,.51)
    for(let j=0;j<8;j++)O(h,['#f59394','#f6deb0','#99ce9d'][i],.39*Math.sin(j*.785),.03,.39*Math.cos(j*.785),.143,.14,.14)
    move(u=>{h.scale.y=1.08-cl(u)*.82;h.scale.x=h.scale.z=.79+.47*cl(u)})
    if(!i){B(f,'porcelain',-3.17,1.26,2.32,1.22,.82,.97,.08);B(f,'lake',-3.17,1.69,2.32,1.2,.06,.94)}
    break}
   case 6:case 8:case 10:case 51:{
    const merge=s===10,track=G(f,merge?x*.62:0,0,merge?-.47:z),len=merge?Math.hypot(x*.76,4):7.34
    if(merge)track.rotation.y=Math.atan2(-x*.76,4)
    else track.rotation.y=pi/2
    for(const d of sides){B(track,'teal',d*.53,.63,0,.1,.26,len)
     for(let j=-1;j<=1;j++)footing(track,d*.48,j*(len/2-.2),.59)}
    for(let j=0;j<Math.floor(len/.25);j++)C(track,'steel',0,.694,-len/2+.14+j*.25,.113,1.01).rotation.z=pi/2
    B(track,'orange',0,.819,len*.28,1,.022,.063)
    if(s===8){rack(h,0,0,1.29,1.42);crate(h,0,.24,0,.51,col);crate(h,0,1.47,0,.39);L(track,'brass',[-.58,2.64,1.89],[.5,2.64,1.89],.045);footing(track,-.58,1.89,2.66)}
    else {crate(h,0,0,0,.66,col);B(h,'milk',0,.668,0,.134,.02,.65)
     if(s===51)crate(h,0,0,-.84,.62,'card')}
    h.rotation.copy(track.rotation)
    move(u=>{let a=Math.tanh((u-.5)*1.84)*(len-.86)*.5;h.position.set(track.position.x+a*Math.sin(track.rotation.y),.81,track.position.z+a*Math.cos(track.rotation.y))})
    if(s===6||s===51){for(const d of sides)footing(track,d*.59,len*.37,1.94);B(track,'teal',0,1.95,len*.37,1.37,.2,.86);B(track,'lit',0,1.83,len*.37,1.06,.05,.36)}
    break}
   case 7:case 11:case 12:case 15:{
    B(f,'iron',0,.046,z,9.41,.08,1.33)
    if(s===11||s===15){
     for(let j=0;j<20;j++)B(f,'wood',-4.33+.46*j,.102,z,.16,.063,1.06)
     for(const d of sides)B(f,'steel',0,.149,z+d*.32,9.35,.07,.081)
     if(s===11){B(f,'porcelain',0,.16,z+.61,8.46,.31,.35);B(f,col,0,.33,z+.46,8.42,.031,.061)}
    }else for(const X of [-1.36,1.36])for(let j=-2;j<=2;j++)B(f,'porcelain',X,.092,z+j*.255,.96,.014,.095)
    vehicle(h,col,s)
    move((u,b,t,p)=>{h.position.set(s===11?-3.5+cl(u)*5.71:3.55*Math.tanh((u-.5)*1.95),s===11||s===15?.186:.093,z);if(s===12&&i===2){h.rotation.y=-.43*(1-cl(u*2));h.position.z+=.34*(cl(u*2)-.5)}})
    if(s===15&&!i){for(let j=0;j<7;j++)B(f,'orange',4.23,.2,-2.6+j*.73,.43,.03,.43);footing(f,-.89,2.07,.89);const gate=G(g,-.89,.91,2.07);B(gate,'porcelain',.91,0,0,1.89,.11,.089);for(let j=0;j<5;j++)B(gate,'red',.2+j*.36,0,0,.14,.12,.1);move((u,b,t,p)=>gate.rotation.z=p&&t===1?1.27:.1)}
    break}
   case 9:case 13:case 39:{
    for(const d of sides){footing(f,x+d*.886,-.66,3.29);B(f,'steel',x+d*.81,1.66,-.49,.058,3.2,.083);for(let j=0;j<9;j++)B(f,'brass',x+d*.864,.23+j*.35,-.55,.13,.05,.16)}
    B(f,'teal',x,3.36,-.64,1.93,.21,.32,.04);B(f,'iron',x,1.57,-1.11,1.73,3.13,.14)
    line(x,2.33,-.98,1.55);h.position.set(x,0,-.16)
    if(s===39){crate(f,x,.6,-.42,.74,col);counter(f,x,-.25,1.6,1.01,.52)
     for(let j=0;j<11;j++)B(h,j%2?col:'linen',0,-.125-j*.244,.44,1.7,.238,.128,.024)
     h.position.y=3.29;move(u=>h.scale.y=.21+Math.abs(.78-u)*1.29)
    }else{
     B(h,col,0,.085,0,1.63,.17,1.49,.04);B(h,'porcelain',0,.17,.64,1.6,.03,.15)
     for(const d of sides){B(h,'steel',d*.766,.66,-.12,.074,1.15,1.23);B(h,col,d*.763,1.24,-.12,.084,.089,1.23)}
     if(s===13){B(h,'porcelain',0,.77,-.59,1.52,1.32,.12);B(h,'teal',0,1.47,0,1.62,.11,1.29);B(h,'lit',0,1.38,0,1.22,.07,.59)}
     move(u=>h.position.y=.08+2.68*cl(u))
    }
    break}
   case 14:case 16:case 17:case 18:case 19:case 35:{
    if(s===14){B(f,'iron',x,.085,-.36,1.78,.17,5.24);for(let d of sides)L(f,'steel',[x+d*.68,.19,-2.89],[x+d*.68,.19,2.23],.049)
     B(h,'teal',0,.14,0,1.55,.26,1.38,.062);B(h,'oak',0,.302,0,1.58,.087,1.38)
     for(const d of sides){for(const l of sides)L(h,'iron',[d*.69,.33,l*.53],[d*.69,1.15,l*.53],.056);L(h,col,[d*.69,1.17,-.61],[d*.69,1.17,.61],.085)}
    }
    if(s===16){
     B(h,'teal',0,0,0,1.5,.31,3.88,.08)
     for(let j=0;j<14;j++)B(h,'oak',0,.18,-1.8+j*.276,1.52,.08,.259)
     for(let d of sides){C(f,'steel',x+d*.87,.8,1.58,.064,1.6);for(let j=0;j<7;j++)C(f,j%2?'porcelain':'red',x+d*.87,.39+j*.139,1.58,.069,.106)}
     B(h,col,0,.23,1.81,1.42,.04,.14)
     move((u,b)=>{h.position.set(x,.26+.74*u,-.12);h.rotation.x=(.78-u)*b*.66})
     break}
    if(s===19){for(const d of sides)B(f,'concrete',x+d*.89,.49,0,.22,.99,4.77)
     B(h,'water',0,0,0,1.57,.18,4.54);B(h,col,0,.11,1.8,1.53,.085,.18)
     for(let j=0;j<5;j++)B(f,'porcelain',x+.76,.16+j*.17,1.54,.06,.055,.55)
     move(u=>h.position.set(x,.12+.89*cl(u),0));break}
    if(s===17||s===35){for(const d of sides){B(f,'steel',x+d*.92,.04,-.22,.082,.12,4.97);C(f,'wood',x+d*.867,.4,1.44,.084,.86)}
     if(s===17){crate(h,0,0,0,.82,col);B(h,'linen',0,.824,0,.14,.02,.82)}else{C(h,col,0,.306,0,.254,.61,.233);C(h,'glass',0,.69,0,.223,.22,.1);C(h,'brass',0,.866,0,.106,.19);C(h,'porcelain',0,.345,0,.261,.204)}
     if(!i){B(f,'oak',0,.97,2.04,6.8,.17,.59);for(const d of sides)B(f,'iron',d*3.03,.5,2.04,.22,.96,.51)}
    }
    if(s===18){boat(h,col);for(const d of sides)C(f,'iron',x+d*.8,.47,1.67,.091,.94)}
    move((u,b)=>{h.position.set(x+([17,35].includes(s)?(b>.5?.34:-.34):0),s===14?.229:.018,-2.51+4.36*u)})
    break}
   case 20:{
    for(const d of sides)L(f,'steel',[x+d*.8,.53,-1.67],[x+d*.8,2.68,-1.67],.084)
    B(f,'teal',x,2.7,-.35,.18,.19,3.1);B(f,'teal',x,2.68,-1.67,1.83,.16,.22);B(h,col,0,0,0,.74,.34,.67,.04);L(h,'steel',[0,0,0],[0,-.92,0],.036)
    R(h,'brass',0,-1,0,.148,.04);crate(f,x,.56,-1.28,.64,col)
    move((u,b)=>{h.position.set(x,2.48,-1.33+2.69*cl(u+.09));h.rotation.z=(u-.78)*b*.49});break}
   case 21:case 25:{
    const centre=s===25?pos*(n===3?1.84:.92):x
    C(f,'iron',centre,.946,0,.84,.21);C(f,'steel',centre,1.05,0,.15,.46)
    h.position.set(centre,1.134,0)
    if(s===25){gear(h,0,0,0,.953,16);C(h,col,0,.15,.62,.122,.066);C(h,'ink',0,.185,.62,.069,.02)
     for(let d of sides)B(f,d<0?'orange':'lake',centre,1,.99*d,.19,.14,.15)
     if(i===2){const latch=B(g,'red',centre,1.36,0,.32,.11,.17);move((u,b)=>latch.position.z=b>.5?.58:-.58)}
    }else{
     C(h,'teal',0,.06,0,.771,.18)
     for(let j=0;j<6;j++)C(h,j? 'steel':col,.56*Math.sin(j*pi/3),.186,.56*Math.cos(j*pi/3),.127,.09, .127,6)
     B(f,'iron',x,1.72,-.94,.33,1.87,.33);B(f,'teal',x,2.62,-.15,.45,.25,1.86,.04)
     const head=G(g,x,2.44,.56);C(head,'steel',0,-.195,0,.095,.391);C(head,col,0,-.411,0,.19,.16)
     move((u,b)=>head.position.y=2.46-.47*cl(u+b*.057))
    }
    move(u=>h.rotation.y=2*pi*(s===25?u+(i===1?1/32:0):u-.78));break}
   case 22:{
    counter(f,0,z,7.12,1.26,.56,'steel')
    for(let d of sides)footing(f,d*1.36,z,2.6)
    B(f,'teal',0,2.6,z,3.04,.19,.74,.04)
    C(h,'steel',0,.46,0,.156,.91);B(h,col,0,0,0,1.82,.29,.86,.06);B(h,'iron',0,-.18,0,1.76,.1,.81)
    move((u,b,t,p)=>h.position.set(0,.85+1.14*Math.abs(Math.sin((u-.5)*2.66))-(p&&t===1?.51:p&&t===3?.89:0),z));break}
   case 23:{
    B(f,'rubber',x,.94,0,1.75,.21,1.47,.04)
    for(const d of sides)B(f,'steel',x+d*.59,1.08,0,.12,.23,1.27)
    C(h,m,x,1.29,0,.52,.51,.48,12);rim(h,m,x,1.55,0,.356,.112);C(h,'iron',x,1.552,0,.227,.03)
    for(let j=0;j<3;j++)B(f,['#ffab54','#da5131','#601d12'][j],x-.37+j*.36,1.065,.65,.31,.034,.12)
    move((u,b)=>{m.color.setHSL(.136-.17*cl(u+.17),.91,.65-.53*cl(u+.17));m.emissive.copy(m.color);m.emissiveIntensity=.42*(1-cl(u));h.scale.y=.89+.13*cl(u+.25);h.position.y=1.04*(1-h.scale.y)});break}
   case 24:{
    B(f,'teal',x,.92,-.18,1.7,.174,2.62)
    for(let d of sides){
     B(f,'steel',x+d*.53,1.05,-.13,.074,.09,2.45)
     const arm=G(h,x,1.04,0)
     C(arm,'teal',0,.18,0,.34,.36);L(arm,'steel',[0,.32,0],[0,.92,0],.101);C(arm,col,0,.93,0,.197,.34)
     for(let side of sides)B(arm,'iron',side*.166,.91,-d*.24,.061,.147,.416)
     if(d<0)B(arm,'brass',0,.92,.35,.261,.27,.24,.023)
     move((u,b)=>arm.position.z=d*(1.165-.88*cl(u+(d===1?b*.057:0))))
    }break}
   case 26:case 28:case 30:{
    B(f,'wood',x,.29,-.22,1.82,.55,2.65,.043);B(f,'#52382b',x,.578,-.22,1.71,.06,2.54)
    for(const d of sides)B(f,'oak',x+d*.87,.59,-.22,.087,.12,2.66)
    if(s===26){tree(f,x,-.62,2.52)
     for(let j=0;j<5;j++){let a=j*1.257;const X=x+.55*Math.cos(a),Y=2.1+.49*Math.sin(a)
      L(f,'wood',[x,1.72,-.6],[X,Y+.2,.01],.047);O(h,m,X,Y,.068,.229,.239,.216);O(h,'leaf',X+.085,Y+.21,.06,.13,.058,.066)}
    }else{
     for(const d of sides)for(let j=0;j<4;j++){
      const X=x+d*.384,Z=-1.14+j*.57
      C(f,'leaf',X,.93,Z,.035,.61)
      for(let k of sides)O(f,'leaf',X+k*.139,1.054,Z,.226,.126,.181).rotation.z=k*.43
      if(s===30)O(h,m,X,1.32,Z,.19,.197,.188)
     }
     if(s===28){
      for(let d of sides)footing(f,x+d*.88,-1.35,2.64)
      C(f,'teal',x,2.59,-1.35,.117,1.89).rotation.z=pi/2
      B(f,'linen',x,2.54,-1.035,1.71,.054,.62)
      B(f,'porcelain',x,.99,1.08,.43,1.68,.15);B(h,col,x,.32,1.192,.215,1,.09)
      for(let j=0;j<6;j++)B(f,'ink',x+.155,.39+j*.227,1.171,.111,.045,.05)
      const shade=B(h,m,x,2.68,-1.06,1.62,.052,.51)
      move((u,b,t,p)=>{const o=h.children[0];o.scale.y=.21+1.37*cl(u);o.position.y=.28+o.scale.y/2;shade.material.color.set(p&&t===2?'#42657b':'#f3cc73')})
     }
    }
    if(s!==28)move(u=>{m.color.setHSL(.42-.48*cl(u+.12),.86,.38);for(const fruit of h.children){fruit.userData.y??=fruit.scale.y;fruit.scale.y=fruit.userData.y*(.66+.67*cl(u+.21))}})
    break}
   case 29:{
    B(f,'oak',-2.9,.23,z,1.34,.46,1.26)
    for(let j=0;j<3;j++)pot(f,-3.33+.43*j,.48,z,.5)
    C(f,'iron',-2.27,.84,z,.088,1.68);C(f,col,-2.27,1.65,z,.22,.21)
    walkway(f,.47,z,4.96,1.39)
    h.position.set(-2.27,1.64,z)
    for(let k=-2;k<=2;k++)pipe(h,'#3ebde6',[[0,0,0],[1.24,.16,.091*k],[2.1,-.166,k*.211],[2.91,-1.55,k*.34]],.033)
    move(u=>h.rotation.y=.37*Math.tanh((u-.5)*3.14));break}
   case 31:{
    B(h,col,0,0,0,.891,.455,.676,.084)
    for(const d of sides)B(h,'steel',d*.387,.444,0,.066,.61,.075)
    B(h,'porcelain',0,.768,0,.94,.1,.69,.04)
    const lamp=C(h,m,0,.077,.34,.092,.045);lamp.rotation.x=pi/2
    move((u,b,t)=>{h.position.set(1.94*Math.sin(u*2*pi),2.39-1.94*Math.cos(u*2*pi),.06);m.color.set(Math.cos(b*6+t*.5)<-.78?'#c02a18':'#38dc87')})
    break}
   case 32:{
    const pole=C(g,'brass',0,1.94,0,.045,2.14)
    O(h,col,0,0,0,.51,.265,.211);O(h,col,.367,.246,0,.166,.33,.182).rotation.z=.38
    O(h,col,.509,.44,0,.246,.136,.139);O(h,'ink',.45,.49,.11,.037,.037,.036)
    for(const d of sides){O(h,col,.38,.61,d*.077,.056,.114,.046);for(let l of sides)L(h,'wood',[d*.277,-.127,l*.107],[d*.39,-.421,l*.139],.065)}
    B(h,'oak',0,.21,0,.37,.12,.45,.048)
    move((u,b,t,p,w,j)=>{const angle=w.frames[j][0]*2*pi+2*pi*[0,-1,1][i]/3
     h.position.set(1.52*Math.sin(angle),1.92+.32*Math.sin(b*6+t*.62)-(p&&i===0&&t===2?.25:0),1.52*Math.cos(angle));h.rotation.y=angle;pole.position.set(h.position.x,1.93,h.position.z)})
    break}
   case 33:case 47:{
    const Y=s===33?3.02:3.43,Z=s===33?z:i*.61-.72
    for(let d of sides)footing(f,d*2.83,Z,Y)
    B(f,'teal',0,Y,Z,5.88,.161,.196)
    h.position.set(0,Y,Z);L(h,'steel',[0,0,0],[0,-2.23,0],.051)
    O(h,col,0,-2.23,0,.339,.339,.339);rim(h,'brass',0,-2.23,0,.344,.029)
    if(s===33)walkway(f,0,z,1.44,1.31)
    move((u,b,t,p,w)=>h.rotation.z=(s===33?Math.sin((u-.5)*2.79):u)*.88)
    break}
   case 34:case 50:{
    if(s===34){
     const X=[-1.64,.17,1.71][i]
     B(h,col,0,0,0,.22,.26,1.47,.037)
     h.position.set(X,1.061,-.17)
     move((u,b)=>h.rotation.y=(b-.5)*1.66)
     if(!i){const ball=O(h,'porcelain',0,0,0,.169,.169,.169)
      move((u,b,t,p)=>{const dx=t===0?-.99:t===1?-.28:-.28-.16*Math.min(t-1,2)
       ball.position.set(dx,.071,t===0?-.6:t===1?0:(p?-.285:.265)*Math.min(t-1,2)*9*u/Math.max(t,1))})}
    }else{
     O(h,col,0,0,0,1,1,1)
     move((u,b,t,p)=>{const radius=.175+.105*Math.sqrt(b);h.scale.setScalar(radius);h.position.set(u,.91+radius,-.2)})
     if(!i){
      const coil=G(g,0,1.1,-.86)
      for(let j=0;j<7;j++)R(coil,'steel',-.06*j,0,0,.106,.023).rotation.y=pi/2
      B(coil,'brass',0,0,0,.12,.291,.29)
      B(f,'iron',0,.985,-.87,4.84,.14,.246)
      move((u,b,t,p,w)=>{const dir=Math.sign(w.a[0][1]);coil.rotation.y=dir<0?pi:0;coil.position.x=dir*(p&&t===2?-.84:-1.24);coil.position.z=p&&t===2?-.48:-.87})
     }
    }break}
   case 37:{
    basin(f,x,0,1.89,2.46,1.19);pipe(f,'steel',[[x,.93,-1.19],[x,1.77,-1.19],[x,1.91,-.79],[x,1.69,-.6]],.067)
    C(f,'#72cfed',x,1.02,-.6,.056,1.32);B(h,'water',x,0,0,1.64,.055,2.22)
    for(let j=0;j<4;j++)B(f,'brass',x+.82,.49+j*.153,-.22,.04,.044,.58)
    move(u=>h.position.y=.24+cl(u)*.929);break}
   case 38:{
    for(let d of sides)footing(f,x+d*.873,0,2.58)
    L(f,'steel',[x-.91,2.57,0],[x+.91,2.57,0],.048)
    for(let j=0;j<12;j++)B(f,'linen',x-.715+j*.13,1.776,.046*Math.sin(j*1.6),.14,1.51,.072)
    for(let d of sides)B(f,col,x+d*.53,2.542,.064,.108,.258,.121)
    const stain=O(h,'lake',x,1.76,.102,.673,.686,.052)
    move(u=>stain.scale.x=stain.scale.y=.82-.71*cl(u));break}
   case 40:case 49:case 52:{
    for(let d of sides)footing(f,x+d*.72,-.83,2.61)
    B(f,'iron',x,2.61,-.84,1.57,.159,.571);C(f,'steel',x,2.87,-.73,.195,.64,.571)
    rim(f,col,x,3.186,-.73,.586,.05)
    if(s===40){
     C(f,'teal',x,2.3,-.74,.197,.46);C(f,'brass',x,2.02,-.74,.104,.161)
     const disc=G(h,x,2.35,-.43);C(disc,'iron',0,0,0,.46,.09).rotation.x=pi/2
     L(disc,col,[0,0,.071],[0,.41,.071],.065)
     const pellets=G(h,x,0,-.72)
     for(let j=0;j<6;j++)O(pellets,'oak',.082*Math.sin(j*2),j*.078,.074*Math.cos(j*2),.069,.074,.069)
     move((u,b,t,p)=>{disc.rotation.z=u*2*pi;pellets.position.y=1.88-.82*((t+(p&&t===2?1:0))%2);pellets.visible=p?t===1||t===3:t%3===0})
     vessel(f,x,.82,-.71,.49,.32,col)
    }else{
     const X=s===52?0:x
     const points=[[x,2.58,-.74],[x,2.22,-.64],[x,1.86,.28],[X,1.54,.69]]
     pipe(f,'glass',points,.202)
     const curve=new T.CatmullRomCurve3(points.map(v=>new T.Vector3(...v)))
     for(let j=0;j<23;j++){
      const v=curve.getPointAt(j/23),o=O(h,col,...v.toArray(),.151,.152,.151)
      move((u,b,t,p)=>{o.visible=!!(j/23<cl(.366+.71*u)||s===49&&p&&t===2&&j<11)&&!(s===49&&p&&t===2&&j>=4&&j<=7);const q=cl((.366+.71*u)*23-j);o.position.copy(curve.getPointAt((j-1+q>0?j-1+q:0)/23));if(s===52)o.scale.x=.123+b*.073})
     }
     if(s===49||!i){vessel(f,X,.82,.687,.396,.493,'glass');rim(f,'brass',X,1.21,.69,.393)}
     if(s===52){
      const swatch=mat('milk').clone()
      C(h,swatch,x,3.195,-.73,.51,.038)
      move((u,b)=>swatch.color.setRGB(b,.17,1-b))
      if(!i){const target=mat('milk').clone();target.color.setRGB(.5,.17,.5);rim(f,target,0,1.32,.69,.41,.073)}
     }
    }
    break}
   case 41:case 42:case 43:{
    const X=pos*2.51
    if(s===43){
     for(let d of sides){B(f,'orange',X+d*.69,.061,2.66,.125,.044,.51);C(f,'rubber',X+d*.73,.23,2.51,.219,.15).rotation.z=pi/2}
     for(let j=0;j<7;j++)B(f,'brass',X-.54+.18*j,.088,2.61,.078,.04,.49)
    }else if(s===42){
     for(let d of sides){footing(f,X+d*.93,-2.55,2.86);B(f,'steel',X+d*.93,2.8,-.16,.17,.19,4.9)}
     B(f,'iron',X,2.8,-2.53,2.05,.25,.55)
     for(let j=0;j<5;j++)B(f,'steel',X-.64+j*.32,2.81,-2.216,.22,.16,.115)
    }else for(let d of sides)B(f,'orange',X+d*.71,.059,0,.096,.032,5.06)

    for(const d of sides){
     B(f,s===43?'concrete':'teal',X+d*.971,.56,0,.147,1.11,5.19)
     B(f,'porcelain',X+d*.971,1.151,0,.173,.092,5.21)
    }
    walkway(f,X,-.13,1.79,5.36)
    B(f,'teal',X,1.08,-2.67,1.91,2.16,.2)
    B(f,'lit',X,1.92,-2.54,1,.19,.08)
    if(s===43){
     B(h,'water',X,0,0,1.734,.077,4.95)
     for(let j=0;j<5;j++)B(f,j===3?'red':'porcelain',X+.88,.19+j*.18,1.41,.069,.056,.5)
     move(u=>h.position.y=.092+cl(.41+u*.65)*1.02)
    }else{
     for(let j=0;j<17;j++)O(h,j%2?'iron':'#778082',.53*Math.sin(j*4),.123*Math.cos(j*2),j*.246,.397,.37,.46)
     if(s===41){for(let j=0;j<6;j++)O(h,j%2?'orange':'lit',-.6+j*.24,-.126,3.97,.141,.28,.175)
      move(u=>{h.position.set(X,.474,-2.39);h.scale.z=.18+cl(.4+u*.66)*.84})}
     else move(u=>{h.position.set(X,2.65-2.42*cl(.41+u*.65),-2.15)})
    }break}
   case 45:{
    for(const d of sides)footing(f,x+d*.83,-.69,2.67)
    B(f,'iron',x,2.71,-.69,1.82,.14,.82)
    B(f,'teal',x,1.76,-.67,1.48,1.67,.51,.069)
    B(f,'ink',x,1.8,-.39,.84,1.39,.07,.036)
    B(f,'steel',x,2.54,-.38,.42,.1,.083)
    B(f,col,x,.91,-.31,1.4,.16,.24)
    for(let j=0;j<6;j++)B(f,'porcelain',x+.53,1.2+.212*j,-.36,.18,.032,.092)
    B(h,col,x,0,-.327,.72,1,.082)
    move(u=>{let bar=h.children[0];bar.scale.y=.14+1.13*(1-cl(.23+u*.74));bar.position.y=1.16+bar.scale.y/2})
    crate(f,x,.023,.42,.78,col)
    for(const d of sides)for(let j=-2;j<=2;j++)L(f,'steel',[x+d*.54,0,.42+.241*j],[x+d*.54,1.1,.42+.241*j],.025)
    for(let d of sides)B(f,'steel',x+d*.54,1.12,.42,.073,.074,1.14)
    break}
   case 44:case 46:{
    if(s===44){
     B(f,'oak',0,.014,z,7.56,.032,.97);for(let d of sides)footing(f,2.93,z+d*.619,1.79)
     B(f,'teal',2.93,1.79,z,.33,.18,1.52)
    }else{
     counter(f,0,z,7.31,1.31,.65);B(f,'steel',2.37,.759,z,.16,.075,1.06)
     for(let d of sides)B(f,'orange',2.37,.84,z+d*.39,.14,.18,.134)
    }
    const y=s===44?.032:.73
    for(let l=0;l<15;l++){
     const j=G(h,-3.31+.45*l,y,z)
     B(j,l%3?col:'porcelain',0,.45,0,s===44?.24:.124,.9,.583,.03)
     move((u,b,t,p)=>j.rotation.z=-1.12*cl((u+.46)*11-l+(p&&l===8&&t>=2?9:0)))
    }
    const lever=B(h,'brass',-.69,y+1.03,z,2.14,.076,.077)
    move((u,b,t,p)=>{lever.visible=!!p;lever.rotation.z=t<2?0:-.29})
    break}
   case 48:{
    const A=[-3.54,2.03,z],D=[3.58,.36,z]
    chute(f,A,D,.94);for(let j=0;j<5;j++)footing(f,-3.54+j*1.78,z,1.99-j*.415)
    B(h,col,0,.214,0,.825,.284,.598,.064)
    for(const d of sides)for(const l of sides)C(h,'rubber',d*.251,.111,l*.298,.11,.077).rotation.x=pi/2
    h.rotation.z=-.23
    move(u=>h.position.set(A[0]+7.12*u,2.09-1.67*u,z))
    break}
   default:throw Error('missing '+s)
   }
  }
 }
 bake(f)
 const cam=new T.PerspectiveCamera(fov,1.6,.035,100);cam.position.set(...eye);cam.lookAt(...at)
 const limited=new T.PerspectiveCamera(s===1?76:106,1.6,.035,100)
 return {scene,cam,limited,targets,update(w,j){
  const t=[0,1,2,3,5][j]
  updates.forEach(fn=>fn(w,j,t))
  if(s===1)body.position.set(t===5?-.64:-1.26,.05,t===5?2.43:1.56)
  body.rotation.y=t===5?pi*.5:pi
  limited.position.copy(body.position);limited.position.y+=([37,41,43].includes(s)?2.33:1.1)
  if([29,43].includes(s)&&t===5){limited.fov=65;limited.updateProjectionMatrix()}else if([29,43].includes(s)){limited.fov=106;limited.updateProjectionMatrix()}
  limited.lookAt(...(t===5?[body.position.x+.38,.18,body.position.z+(s===43?3.6:1.25)]:s===1?[-.75,.88,0]:[0,1,0]))
 }}
}
