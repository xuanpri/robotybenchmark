import {box,bar,cyl,group,ring,oval,pot,crate,pipe,bake} from '../../assets/kit'
import active from '../layout/active.json'
export {paving,wall,panes,sideWall,drawers,panel,storage,fence,planting,vent,lamp}
import sites from './sites.json'
export const fitted=id=>sites.includes(id.slice(0,2))
const ends=[-1,1]
function paving(p,x,z,w,d,tile,finish='porcelain'){
 const cols=Math.ceil(w/tile),rows=Math.ceil(d/tile)
 box(p,'linen',x,.001,z,w,.003,d)
 for(let i=0;i<cols;i++)for(let j=0;j<rows;j++){
  box(p,finish,x+w*((i+.5)/cols-.5),.005,z+d*((j+.5)/rows-.5),w/cols-.012,.006,d/rows-.012)
 }
}
function wall(p,x,z,w,h,skin='porcelain'){
 box(p,skin,x,h/2,z,w,h,.14)
 box(p,'teal',x,.40,z+.08,w,.8,.07)
 box(p,'oak',x,.82,z+.10,w,.085,.12)
 box(p,'wood',x,.09,z+.12,w,.14,.09)
 box(p,'teal',x,h,z,w+.08,.16,.24)
 for(const d of ends)box(p,'marine',x+d*(w/2-.055),h/2,z+.08,.11,h,.11)
}
function panes(p,x,y,z,w,h){
 box(p,'lake',x,y,z,w,h,.05)
 for(let i=-2;i<=2;i++)box(p,'milk',x+i*w/4,y,z+.04,.048,h,.052)
 for(const d of [-1,0,1])box(p,'milk',x,y+d*h/2,z+.04,w+.08,.054,.058)
 box(p,'oak',x,y-h/2-.065,z+.077,w+.19,.09,.25)
}
function fence(p,x,z,w){
 for(const y of [.30,.69])box(p,'oak',x,y,z,w,.09,.091)
 const n=Math.ceil(w/1.35)
 for(let i=0;i<=n;i++){
  const a=x-w/2+i*w/n
  box(p,'teal',a,.42,z,.103,.84,.105)
  box(p,'porcelain',a,.86,z,.14,.07,.14)
 }
}
function crossing(p){
 paving(p,0,1.85,8.45,3.95,.79,'porcelain')
 for(const x of [-2.85,2.85])fence(p,x,-2.72,2.54)
 for(const x of [-3.58,-3.06,2.83,3.34,3.85])pot(p,x,0,-2.37,.87)
 const hut=group(p,1.88,0,-2.97)
 wall(hut,0,0,2.42,1.98,'teal')
 panes(hut,0,1.37,.12,1.72,.77)
 for(const d of ends)box(hut,'wood',d*1.13,.93,.41,.12,1.86,.79)
 box(hut,'marine',0,2.02,.42,2.74,.16,1.29,.045)
 for(let i=0;i<11;i++)box(hut,'teal',-1.23+i*.245,2.12,.42,.042,.06,1.27)
 box(p,'wood',0,.041,3.34,2.74,.065,.66)
 for(let j=0;j<8;j++)box(p,'oak',-1.17+j*.334,.08,3.34,.324,.035,.65)
 for(const x of [-3.75,-3.29])crate(p,x,.01,2.66,.43)
}
export function furnish(parent,id){
 if(!fitted(id))return
 const n=id.slice(0,2),p=group(parent)
 if(n==='15')crossing(p)
 else workshop(p,n)
 bake(p)
}
// Work bays share joinery and finishes, while the envelope follows each machine.
function sideWall(p,side,z,length,h){
 const g=group(p,side*4.18,0,z)
 g.rotation.y=-side*Math.PI/2
 wall(g,0,0,length,h)
 return g
}
function drawers(p,x,z,width,top=.93){
 box(p,'teal',x,top/2,z,width,top,.68,.035)
 box(p,'oak',x,top,z,width+.08,.094,.73,.02)
 for(let i=0;i<3;i++){
  const y=top*(.22+i*.28)
  box(p,'porcelain',x,y,z+.35,width-.13,top*.23,.045,.015)
  bar(p,'steel',[x-.17,y,z+.4],[x+.17,y,z+.4],.021)
 }
}
function panel(p,x,y,z,w){
 box(p,'marine',x,y,z,w,.84,.077,.02)
 for(let i=0;i<6;i++){
  const a=x+(i-2.5)*w*.15
  ring(p,'brass',a,y+.19,z+.064,.071,.017)
  bar(p,'steel',[a,y+.13,z+.065],[a,y-.23,z+.065],.026)
  box(p,i%3?'oak':'orange',a,y-.19,z+.066,.074,.17,.07,.014)
 }
}
function vent(p,x,y,z,w){
 box(p,'marine',x,y,z,w,.57,.13,.035)
 for(let i=0;i<6;i++)box(p,'steel',x,y-.19+i*.077,z+.084,w-.12,.032,.046)
}
function storage(p,x,z,w,h){
 for(const dx of ends)for(const dz of ends)box(p,'teal',x+dx*w/2,h*.5,z+dz*.32,.088,h,.088)
 for(const y of [.16,h*.48,h*.90]){
  box(p,'oak',x,y,z,w+.11,.08,.71)
  for(const d of ends)crate(p,x+d*w*.24,y+.04,z,Math.min(.51,w*.41),'wood')
 }
}
function lamp(p,x,y,z){
 box(p,'teal',x,y,z,.95,.16,.28,.035)
 box(p,'lit',x,y-.042,z+.144,.81,.06,.024)
}
function workshop(p,n){
 if(n==='30'||n==='52')return annex(p,n)
 if(n==='26'||n==='33')return garden(p,n)
 const timber=['25','34','48'].includes(n)
 if(timber){
  for(let j=0;j<24;j++)box(p,j%5?'oak':'wood',0,.004,-3.035+j*.294,8.44,.008,.285)
 }else paving(p,0,.34,8.44,7.02,n==='49'?.57:.91,active.includes(n)?'#c5c3b6':'porcelain')
 switch(n){
 case '22':{
  wall(p,0,-3.10,8.4,2.93,'teal')
  for(const x of [-2.55,0,2.55])panes(p,x,2.13,-2.97,2.23,1.01)
  const g=sideWall(p,-1,-1.2,3.76,2.37)
  panel(g,0,1.64,.15,2.68)
  drawers(g,.23,.54,2.17)
  storage(p,3.33,-2.26,1.23,1.91)
  for(const x of [-2.45,2.45])box(p,'teal',x,.39,-.37,.54,.64,.105,.02)
  for(let i=0;i<5;i++)box(p,'brass',-.37+i*.185,.695,.63,.097,.034,.065)
  break
 }
 case '23':{
  wall(p,0,-3.08,8.4,3.12,'marine')
  for(let j=0;j<9;j++)for(let i=0;i<12;i++){
   const x=(i-5.5)*.56+(j%2?.14:-.14)
   box(p,(i+3*j)%5?'clay':'wood',x,.97+j*.192,-2.95,.546,.179,.086)
  }
  for(const x of [-1.52,1.52]){
   vent(p,x,2.75,-2.83,1.55)
   pipe(p,'iron',[[x,2.4,-1.99],[x,2.76,-2.05],[x,2.76,-2.77]],.135)
  }
  const g=sideWall(p,1,-1.23,3.67,2.18)
  panel(g,.07,1.56,.15,2.58);drawers(g,.07,.53,2.52)
  for(let j=0;j<5;j++)cyl(g,'iron',-.80+j*.38,1.07,.51,.125,.18)
  for(const x of [-1.43,1.43])box(p,'wood',x,.49,-.44,1.64,.068,.066)
  break
 }
 case '24':{
  wall(p,0,-3.09,8.38,2.66)
  for(const x of [-1.56,1.56]){
   panes(p,x,1.84,-2.97,2.41,1.17)
   for(const d of ends){
    const a=x+d*1.30
    box(p,'teal',a,1.34,-2.53,.085,2.68,.082)
    box(p,'orange',a,.08,-2.53,.29,.16,.24)
   }
   box(p,'teal',x,2.66,-2.53,2.72,.12,.17)
   box(p,'glass',x,1.34,-2.53,2.51,2.44,.034)
   lamp(p,x,2.54,-2.48)
   cyl(p,'teal',x,.018,-.90,.81,.028)
   ring(p,'brass',x,.043,-.90,.76,.022).rotation.x=Math.PI/2
  }
  const g=sideWall(p,-1,-.93,4.33,1.88)
  vent(g,.75,1.34,.17,1.55)
  drawers(p,3.29,-1.76,1.26)
  for(const x of [2.91,3.29,3.67])cyl(p,'steel',x,1.06,-1.78,.12,.16)
  break
 }
 case '25':{
  wall(p,0,-3.09,8.37,2.68,'teal')
  panel(p,-1.56,1.79,-2.92,2.87)
  panes(p,1.65,1.82,-2.95,2.65,1.12)
  for(const x of [-1.58,1.58])drawers(p,x,-.89,1.79,.72)
  const g=sideWall(p,-1,-.88,4.31,2.03)
  panes(g,0,1.42,.13,2.74,.79)
  storage(p,3.39,-2.16,1.12,1.63)
  for(const x of [-2.45,-1.6,-.75])ring(p,'brass',x,1.86,-2.77,.18,.031)
  break
 }
 default:interior(p,n)
 }
}

function planting(p,x,z,length,count,height){
 box(p,'wood',x,.19,z,length,.36,.62,.035)
 box(p,'clay',x,.38,z,length-.10,.06,.52)
 for(let i=0;i<count;i++)pot(p,x+length*((i+.5)/count-.5),.41,z,height*(.78+.18*(i%3)))
}
function garden(p,n){
 if(n==='26'){
  paving(p,0,1.85,8.4,3.91,.84,'#d4cdb6')
  fence(p,0,-3.04,8.06)
  const house=group(p,.02,0,-3.10)
  wall(house,0,0,2.42,2.50,'wood')
  panes(house,0,1.59,.14,1.66,1.06)
  for(const d of ends){
   const roof=box(house,'teal',d*.67,2.76,.29,1.52,.13,1.12,.027);roof.rotation.z=-d*.39
   box(house,'teal',d*1.13,1.24,.22,.11,2.50,.11)
  }
  for(const x of [-2.89,2.89])planting(p,x,-2.55,1.54,4,.86)
  for(const x of [-1.52,1.52]){
   for(const dx of [-.38,0,.39]){
    bar(p,'wood',[x,1.19,-1.14],[x+dx,1.80,-.57],.043)
    const leaf=oval(p,'leaf',x+dx+.09,1.83,-.57,.152,.048,.067)
    leaf.rotation.z=.34
   }
   for(const d of ends)box(p,'oak',x+d*.90,.24,-.9,.079,.52,1.78)
   for(let j=0;j<4;j++)pot(p,x-.67+j*.44,.42,-.31,.33)
  }
  storage(p,-3.29,2.94,1.12,1.25)
  fence(p,-1.72,3.57,2.32)
  planting(p,-1.58,3.12,1.72,4,.49)
 }else{
  paving(p,0,.38,8.45,6.99,.97,'#c9c5b3')
  const shed=group(p,-1.66,0,-3.06)
  wall(shed,0,0,4.84,2.10,'teal')
  panes(shed,-1.12,1.37,.15,1.97,.70)
  panel(shed,1.24,1.37,.15,1.84)
  box(shed,'wood',0,2.11,.32,4.89,.12,.82)
  for(const x of [-3.68,3.68]){
   const rail=group(p,x,0,-.53);rail.rotation.y=Math.PI/2
   fence(rail,0,0,3.98)
   for(const z of [-2.63,1.62])pot(p,x,.01,z,.98)
  }
  for(const x of [-1.52,1.52])for(const z of [-1.75,-.05]){
   for(const dx of ends)box(p,'teal',x+dx*.33,.14,z,.12,.27,.33)
   for(const y of [.39,.58,.77])box(p,'orange',x,y,z,.16,.066,.17)
  }
  storage(p,-3.23,2.62,1.26,1.36)
 }
}
function annex(p,n){
 if(n==='30'){
  paving(p,0,0,10.32,7.43,.84,'#d1cbb6')
  const back=group(p,0,0,-3.66)
  wall(back,0,0,9.68,1.24,'teal')
  for(const x of [-3.15,0,3.15])panes(back,x,1.94,.12,2.93,1.20)
  for(const x of [-4.72,-1.57,1.57,4.72])box(back,'teal',x,1.36,.08,.13,2.72,.12)
  box(back,'teal',0,2.64,.08,9.53,.14,.14)
  for(const x of [-4.40,4.40]){
   bar(p,'teal',[x,0,1],[x,2.85,1],.066)
   const row=group(p,x,0,-1.42);row.rotation.y=Math.PI/2
   planting(row,0,0,4.24,8,.84)
  }
  for(const x of [-1.65,1.60]){
   for(const z of [-2.92,-2.23,-1.54,-.85,-.27])pot(p,x,.43,z,.54)
  }
  planting(p,-3.63,2.94,2.54,6,.76)
  for(const z of [-2.96,-2.53])for(const x of [3.07,3.51,3.89])pot(p,x,.90,z,.40)
  fence(p,3.44,3.29,2.89)
 }else{
  // The sampler's panorama looks in the positive Z direction.
  paving(p,0,0,9.42,7.29,.72,'#d5cfbc')
  const room=group(p,0,0,3.44);room.rotation.y=Math.PI
  wall(room,0,0,9.33,2.83)
  panes(room,-.37,1.88,.14,3.27,1.21)
  for(const x of [-3.32,2.91]){
   drawers(room,x,.53,2.24)
   box(room,'oak',x,1.80,.32,2.33,.08,.45)
   for(const y of [.99,1.85])for(let j=0;j<6;j++){
    const a=x-.92+j*.367
    cyl(room,j%2?'porcelain':'glass',a,y+.16,.34,.107,.31)
    cyl(room,'lake',a,y+.33,.34,.11,.052)
   }
  }
  const side=group(p,-4.54,0,.29);side.rotation.y=Math.PI/2
  wall(side,0,0,6.32,1.78,'teal')
  for(const z of [-.60,-2])for(const x of [-2,0,2]){
   box(p,'porcelain',x,.39,z,1.71,.55,.81,.019)
   box(p,'wood',x,.56,z-.42,.39,.039,.047)
  }
 }
}
function interior(p,n){
 switch(n){
 case '34':{
  wall(p,0,-3.10,8.38,2.86,'teal')
  for(let i=0;i<17;i++){
   const x=-3.77+i*.47
   box(p,i%2?'porcelain':'clay',x,2.52,-2.81,.465,.075,.64)
   box(p,i%2?'porcelain':'clay',x,2.40,-2.51,.466,.24,.08,.019)
   oval(p,'lit',x,2.27,-2.52,.068,.073,.068)
  }
  for(const x of [-2.64,-.94,.76,2.46]){
   ring(p,'brass',x,1.68,-2.96,.42,.049)
   for(let i=0;i<5;i++)oval(p,'lit',x+.27*Math.cos(i*1.257),1.68+.27*Math.sin(i*1.257),-2.96,.054,.054,.054)
  }
  const g=sideWall(p,-1,-1.06,4.04,1.91)
  drawers(g,.12,.53,2.72)
  for(let j=0;j<6;j++)oval(g,j%2?'orange':'lake',-1.04+j*.43,1.12,.50,.14,.14,.14)
  for(const x of [-2.33,-.77,.78])drawers(p,x,-1.10,1.48,.58)
  planting(p,-3.33,2.92,1.2,3,.73)
  break
 }
 case '42':{
  const left=sideWall(p,-1,-.40,5.48,2.53)
  for(const u of [-1.62,0,1.62])vent(left,u,1.82,.17,1.19)
  for(const x of [-2.33,-.73,.73,2.33]){
   box(p,'teal',x,.75,-.86,.153,.14,3.34)
   box(p,'oak',x,.86,-.86,.17,.08,3.38)
   box(p,'teal',x,.52,.81,.18,1.04,.19)
  }
  for(const x of [-1.52,1.52]){
   box(p,'teal',x,1.66,-2.30,.21,.17,.24)
   lamp(p,x,1.58,-2.22)
   for(let j=0;j<4;j++)box(p,'porcelain',x,.041,1.03+j*.23,.86,.017,.12)
  }
  drawers(p,3.36,-1.35,1.12)
  for(const x of [3.09,3.48]){
   cyl(p,'orange',x,1.32,-1.36,.145,.68)
   cyl(p,'iron',x,1.69,-1.36,.075,.085)
   bar(p,'rubber',[x-.11,1.74,-1.36],[x+.12,1.74,-1.36],.025)
  }
  break
 }
 case '43':{
  const left=sideWall(p,-1,-.59,5.06,2.49)
  for(const u of [-1.55,0,1.55]){vent(left,u,1.67,.18,1.26);lamp(left,u,2.21,.19)}
  for(const x of [-3.65,0,3.65]){
   box(p,'teal',x,1.16,-2.90,.41,2.32,.36)
   for(let j=0;j<4;j++)box(p,j%2?'orange':'porcelain',x,.42+j*.20,-2.70,.42,.15,.052)
  }
  for(const x of [-1.52,1.52]){
   box(p,'teal',x,2.22,-2.65,.22,.14,.32)
   lamp(p,x,2.18,-2.58)
   for(const d of ends){
    const a=x+d*.84
    for(let j=0;j<5;j++)box(p,j%2?'porcelain':'orange',a,.095,1.15-j*.25,.145,.17,.24)
   }
   for(let j=0;j<6;j++)box(p,'steel',x-.53+j*.21,.024,1.26,.14,.029,.23)
  }
  for(const z of [-2.37,-1.92,-1.47])cyl(p,'rubber',3.07,.15,z,.21,.29)
  break
 }
 case '48':{
  wall(p,.85,-3.08,6.54,2.32,'teal')
  for(const x of [-1.38,.80,2.98])panes(p,x,1.55,-2.96,1.82,1.06)
  for(const x of [-2.36,-.15,2.05,4.04]){
   box(p,'wood',x,1.20,-2.79,.14,2.40,.14)
   bar(p,'wood',[x,1.79,-2.79],[x,2.36,-2.13],.069)
  }
  box(p,'teal',.82,2.43,-2.62,6.72,.14,1.12)
  for(const x of [-1.62,0,1.62,3.24])lamp(p,x,2.29,-2.29)
  const g=group(p,-3.84,0,-.51);g.rotation.y=Math.PI/2
  fence(g,0,0,3.69)
  planting(p,-3.16,2.55,1.74,4,.81)
  for(let j=0;j<7;j++)box(p,'wood',-2.92+j*.245,1.67-j*.108,-1.10+j*.049,.094,.093,.76)
  break
 }
 case '49':{
  wall(p,0,-3.09,8.36,2.83)
  for(const x of [-2.35,2.35]){
   panes(p,x,1.95,-2.97,2.50,1.04)
   lamp(p,x,2.65,-2.88)
  }
  const g=sideWall(p,-1,-1.30,3.56,2.79)
  for(const y of [1.01,1.81]){
   box(g,'oak',0,y,.32,3.15,.088,.52)
   for(let i=0;i<7;i++){
    const a=-1.32+i*.44
    cyl(g,'porcelain',a,y+.231,.32,.142,.37)
    cyl(g,i%2?'teal':'wood',a,y+.44,.32,.15,.053)
   }
  }
  drawers(p,3.20,-.79,1.36)
  for(const x of [2.93,3.45]){
   cyl(p,'glass',x,1.24,-.82,.18,.54)
   cyl(p,'water',x,1.10,-.82,.15,.23)
   ring(p,'steel',x,1.52,-.82,.18,.02).rotation.x=Math.PI/2
  }
  break
 }
 case '51':{
  wall(p,0,-3.12,8.34,2.88,'teal')
  for(const x of [-1.52,1.52]){
   box(p,'marine',x,1.03,-3.02,1.78,2.06,.05)
   lamp(p,x,2.52,-2.92)
   for(let j=0;j<4;j++)box(p,'steel',x,.53+j*.24,-2.97,1.70,.205,.065)
  }
  const g=sideWall(p,-1,-.86,4.37,2.42)
  panes(g,.20,1.62,.14,2.94,1.08)
  storage(p,-3.28,-1.83,1.03,1.85)
  storage(p,3.27,-1.73,1.18,1.69)
  for(const x of [-3.56,-3.12,-2.68])box(p,'oak',x,.077,2.66,.40,.14,1.08)
  for(const x of [-3.43,-2.83])crate(p,x,.15,2.57,.53)
  break
 }
 }
}
