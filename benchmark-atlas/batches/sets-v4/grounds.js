import {T,group,box,cyl,bar,pipe,oval,ring,bench,crate,pot,bake} from '../../assets/kit'
import {branch,spout} from './tracer'
import {bottlePoint,tubePoint} from './interaction'
import {station} from './workstations'
import {stations,waters,dominoPoint,flow} from './geography'
const signs=[-1,1]
function slab(p,m,x,z,w,d,top=0){return box(p,m,x,top-.12,z,w,.24,d)}
function rail(p,a,b,y=1,m='steel'){
 for(const u of [0,.5,1])bar(p,m,[a[0]*(1-u)+b[0]*u,0,a[1]*(1-u)+b[1]*u],[a[0]*(1-u)+b[0]*u,y,a[1]*(1-u)+b[1]*u],.045)
 bar(p,m,[a[0],y,a[1]],[b[0],y,b[1]],.055)
}
function deck(p,x,z,w,d){slab(p,'wood',x,z,w,d);for(let n=0;n<d*4;n++)box(p,'oak',x,-.015,z-d/2+n*.25,w,.04,.226)}
function rack(p,x,z,w,h=2.6){for(const dx of signs)for(const dz of signs)box(p,'teal',x+dx*w*.48,h/2,z+dz*.4,.10,h,.10)
 for(let i=0;i<3;i++){const y=.16+i*(h-.4)/2;box(p,'orange',x,y,z,w,.13,.91);for(let j=0;j<3;j++)crate(p,x+(j-1)*w*.29,y+.07,z,.48)}}
function building(p,x,z,w,h,m='porcelain'){
 box(p,m,x,h/2,z,w,h,.50);box(p,'marine',x,h,z,w+.18,.16,.76)
 for(let j=0;j<Math.floor(w/.9);j++)box(p,'lake',x-w/2+.52+j*.89,h*.62,z+.27,.55,.6,.08)
}
function conveyor(p,a,b,y=.7,w=.82){
 const len=Math.hypot(b[0]-a[0],b[1]-a[1]),g=group(p,(a[0]+b[0])/2,0,(a[1]+b[1])/2);g.rotation.y=-Math.atan2(b[1]-a[1],b[0]-a[0])
 box(g,'iron',0,y-.11,0,len,.15,w)
 for(let j=0;j<len/.20;j++)bar(g,'steel',[-len/2+j*.20,y-.045,-w*.46],[-len/2+j*.20,y-.045,w*.46],.055)
 for(const s of signs){box(g,'teal',0,y+.01,s*w*.52,len,.13,.08);for(const end of signs)box(g,'iron',end*len*.37,y*.45,s*w*.4,.10,y*.9,.1)}
}
function awning(p,x,z,w,h,m){box(p,m,x,h,z,w,.14,1.1);for(const dx of signs)bar(p,'iron',[x+dx*w*.44,0,z-.36],[x+dx*w*.44,h,z-.36],.055)}
function bridge(p,x,z){const h=1.8
 // Open-grate inspection span. The deep side fascia still blocks the bank view.
 for(const s of signs)box(p,'wood',x+s*.72,h,z,.119,.24,3.7)
 for(let j=0;j<18;j++)box(p,'oak',x,h+.05,z-1.78+j*.21,1.49,.135,.068,.012)
 for(const dx of signs){for(let n=0;n<4;n++)bar(p,'teal',[x+dx*.77,h+.18,z-1.8+n*.9],[x+dx*.77,h+.84,z-1.36+n*.9],.050)
 bar(p,'teal',[x+dx*.77,h+.84,z-1.83],[x+dx*.77,h+.84,z+1.83],.08)}
 for(const dz of signs){const pier=box(p,'concrete',x,.54,z+dz*1.65,.68,2.35,.42);if(dz<0)pier.userData.viewPart='inspection-pier'}
 for(const dx of signs){box(p,'teal',x+dx*.74,h+.26,z,.09,.5,3.7);bar(p,'brass',[x+dx*.74,h+.59,z-1.87],[x+dx*.74,h+.59,z+1.87],.045)}
}
function glasshouse(p){
 for(let j=0;j<5;j++){const x=-4.4+j*2.2
  bar(p,'teal',[x,0,-3.4],[x,2.85,-3.4],.075);bar(p,'teal',[x,2.85,-3.4],[x,3.75,-1.2],.065)
  bar(p,'teal',[x,3.75,-1.2],[x,2.85,1],.055)}
 for(const [z,h] of [[-3.4,2.85],[-1.2,3.75],[1,2.85]])bar(p,'steel',[-4.45,h,z],[4.45,h,z],.055)
 box(p,'glass',0,1.4,-3.44,8.8,2.8,.05)
}
function channel(p,points,w){for(let i=1;i<points.length;i++){const [x,z]=points[i-1],[xx,zz]=points[i],len=Math.hypot(xx-x,zz-z)
 const g=group(p,(x+xx)/2,0,(z+zz)/2);g.rotation.y=-Math.atan2(zz-z,xx-x)
 box(g,'water',0,-.13,0,len+.06,.09,w);for(const s of signs)box(g,'concrete',0,-.06,s*w/2,len,.24,.10)
}}
const builders={
 forklift(p){slab(p,'iron',.6,-.9,9,2.9,.014);for(const x of [-3.8,-1.5])rack(p,x,-3.35,2.1);rack(p,-4.1,.7,1.65,1.55)
 for(const z of [-1.85,-.2])for(let n=0;n<5;n++)box(p,'milk',.75,.029,z-.54+n*.25,1.15,.025,.09)
 for(const x of [-2,4.35])for(const z of [-2.6,.6])cyl(p,'brass',x,.34,z,.12,.68)},
 rack(p){for(const x of [-3.65,0,3.65])rack(p,x,-3.2,3.35,3)
 for(const z of [-1.85,-.2])for(const s of signs)box(p,'steel',0,.065,z+s*.32,7.5,.12,.07)
 for(let n=0;n<5;n++)box(p,'oak',-3.7+n*.19,.08,1.1,.12,.16,1.05)},
 lift(p){
 const ramp=box(p,'steel',2.54,.15,.18,1.06,.13,2.19);ramp.rotation.x=Math.atan(.44/2.14)
 slab(p,'steel',1.91,-.90,2.25,.85,.44)
 for(const x of [2.02,3.06])bar(p,'brass',[x,.33,1.25],[x,.77,-.89],.035)
 building(p,-1.95,-3.6,4.9,3.1,'concrete')
 for(const i of [0,1]){const x=i?1.3:-1.3,z=-.2-1.65*i;box(p,'iron',x,1.3,-3.28,2.2,2.6,.12)
 for(let j=0;j<10;j++)box(p,'steel',x,.17+j*.25,-3.18,2,.11,.08)
 for(const dx of signs){box(p,'marine',x+dx*.82,.94,z-.45,.11,1.88,.14);cyl(p,'brass',x+dx*.82,.3,z+.48,.09,.6)}
 }},
 parcel(p){for(const i of [0,1]){const a=flow(i,-1.4),b=flow(i,0);conveyor(p,[a[0],a[2]],[b[0],b[2]],.74)}
 conveyor(p,[0,-.6],[3.65,-.6],.74);conveyor(p,[.52,-.55],[.03,1.62],.42,.57)
 for(const x of [.55,1.8])for(const z of [-1.14,-.10])box(p,'iron',x, .92,z,.08,1.84,.09)
 for(let j=0;j<8;j++)box(p,'teal',.51+j*.19,1.77,-.6,.064,.14,.39);box(p,'teal',1.18,1.24,-.08,1.55,.99,.11)
 for(let j=0;j<6;j++)box(p,'rubber',.46,1.35,-1+j*.16,.04,.58,.13)
 rack(p,-3.25,-3.25,2.45,1.8)},
 traffic(p){slab(p,'iron',0,-.9,10,2.75,.01);slab(p,'iron',.8,-1.2,2.25,5.9,.015)
 building(p,-2.5,-3.5,4.3,3.2,'clay');building(p,2.45,-3.9,3.6,2.45,'linen')
 for(const x of [-1.3,2.4]){bar(p,'iron',[x,0,.68],[x,2.4,.68],.07);box(p,'rubber',x,2.10,.68,.29,.72,.28)
 for(const [j,m] of ['red','brass','leaf'].entries())oval(p,m,x,2.32-.2*j,.84,.075,.075,.025)}
 for(let n=0;n<7;n++)box(p,'porcelain',.75,.034,-2.05+.34*n,1.32,.028,.15)},
 walkway(p){for(const z of [-1.85,-.2]){box(p,'rubber',0,.014,z,8.6,.06,.80)
 for(const s of signs){for(const [l,r] of [[-4,-1.02],[2.4,4]]){bar(p,'steel',[l,.34,z+s*.46],[r,.34,z+s*.46],.065);box(p,'glass',(l+r)/2,.17,z+s*.46,r-l,.32,.05)}}}
 for(let n=0;n<8;n++)box(p,'concrete',-3.6+n*.27,.095*(n+1),-3,.29,.19*(n+1),1.55)
 for(const x of [-4.2,0,4.2]){bar(p,'steel',[x,0,-3.6],[x,3,-3.6],.085);bar(p,'steel',[x,3,-3.6],[x,2.7,-1],.08)}},
 crate(p){bridge(p,.18,-1.55);
 for(let n=0;n<15;n++){const x=-4.7+n*.62;oval(p,'sage',x,-.22,-3.02+.27*Math.sin(n*.5),.53,.23,.42)
 bar(p,'#98caca',[x,-.207,-1.9+.65*Math.sin(n*.4)],[x+.43,-.207,-1.91+.65*Math.sin(n*.4)],.014)}
 for(const x of [-4.7]){cyl(p,'wood',x,.55,-3.04,.13,1.72);oval(p,'leaf',x,1.56,-3.04,.67,.92,.62)}deck(p,-3.22,.82,2.1,1.5);deck(p,2.8,.71,2,1.6)
 for(const x of [-4.3,-3.8,3.7,4.1]){oval(p,'concrete',x,-.14,-2.5,.5,.36,.47);for(let n=0;n<4;n++)bar(p,'leaf',[x+.1*n,-.3,-2.7],[x+.08*n,.48,-2.62],.025)}
 for(const x of [1.30,2.85]){bar(p,'iron',[x,0,.44],[x,1.55,.44],.065);bar(p,'brass',[x,1.5,.44],[x,1.5,-.49],.055)}},
 ferry(p){for(const x of [-2.35,1.9]){deck(p,x,-.75,1.30,2.7);deck(p,x+.67,-1.65,.85,.81);rail(p,[x-.64,-1.8],[x-.64,.1],.74)
 for(const z of [-2,-.7])cyl(p,'rubber',x+.75,-.08,z,.18,.52)}
 awning(p,-3.05,2.9,2.2,2.32,'teal');rail(p,[-4.6,.36],[-3.2,.36],.8)},
 transfer(p){deck(p,0,.77,8.4,1.30);for(const x of [-3.2,3.3]){
 box(p,'brass',x,1.5,.34,.23,3,.23);box(p,'brass',x,2.98,-.95,.19,.2,2.8)
 bar(p,'iron',[x,1.75,.34],[x,2.98,-1.92],.08);bar(p,'rubber',[x,2.98,-2.16],[x,1.48,-2.16],.025)}
 for(let n=0;n<4;n++)crate(p,-4.1+n*.71,0,2.4,.69)},
 crop(p){glasshouse(p);for(const i of [0,1]){const x=i?1.6:-1.65;box(p,'wood',x,.20,-1.7,1.65,.41,3.8);box(p,'#463a2d',x,.42,-1.7,1.50,.06,3.62)
 for(let j=0;j<4;j++)for(const dx of [-.45,.43])pot(p,x+dx,.44,-2.95+j*.63,.76)}
 for(let n=0;n<7;n++)slab(p,'linen',0,-3+n*.62,.92,.56,.015)
 bench(p,3.4,-2.7,1.65,'oak',.81)},
 carousel(p){cyl(p,'wood',0,.11,-1.18,2.55,.22);cyl(p,'teal',0,1.28,-1.18,.23,2.56);cyl(p,'clay',0,2.69,-1.18,2.65,.42,.44).userData.viewPart='carousel-canopy'
 for(let n=0;n<12;n++){const a=2*Math.PI*n/12;bar(p,'brass',[0,2.58,-1.18],[2.48*Math.cos(a),2.48,-1.18+2.48*Math.sin(a)],.04)
 oval(p,'lit',2.55*Math.cos(a),2.51,-1.18+2.55*Math.sin(a),.09,.09,.09)}
 for(const x of [-2.4,2.4])rail(p,[x,1.2],[x,2.2],.65)},
 bottle(p){for(const branch of [0,1]){
 const points=Array.from({length:31},(_,n)=>{const [x,,z]=bottlePoint(branch,-1.82+2.23*n/30);return [x,z]})
 channel(p,points,.84)}
 for(const x of [-2,2.2]){deck(p,x,.44,1.65,1.1);oval(p,'concrete',x,-.10,-3.68,.37,.31,.32)}
 for(let n=0;n<6;n++)pot(p,-4.1+.32*n,0,1.6,.95)},
 curtain(p){building(p,0,-3.65,9,2.85,'linen');box(p,'linen',-4.3,1.35,-1.15,.16,2.7,5)
 for(const i of [0,1]){const x=i?1.45:-1.45,z=-.2
 box(p,'oak',x,.57,z-.16,2.0,.09,.55);bar(p,'brass',[x-1.18,1.98,z],[x+1.18,1.98,z],.05)
 for(const dx of signs)box(p,'wood',x+dx*1.15,.98,z,.09,1.96,.16)}
 box(p,'linen',-3.2,.34,1.8,1.45,.67,.83,.08);box(p,'sage',-3.2,.77,2.14,1.48,.68,.18,.06);pot(p,3.6,0,-2.8,1.45)},
 domino(p){bench(p,-1.15,-.74,3.4,'oak',.77)
 for(const i of [0,1]){const last=dominoPoint(i,13),z=last[2]
 const g=group(p,1.2,0,(z-.72)/2);g.rotation.y=-Math.atan2(z+.72,3.15);bench(g,0,0,3.65,'oak',.77)
 const pt=dominoPoint(i,10);for(const dx of [-.12,.12])box(p,'iron',pt[0]+dx,.87,pt[2],.05,.08,.55)}
 for(let n=0;n<4;n++){const x=-3+n*.36;box(p,'clay',x,.35,-2.9,.20,.7,.40)}
 bench(p,-2.5,-3.1,2.6,'wood',.8)},
 tracer(p,id){const mixed=id==='52-L2'
 for(const i of [0,1]){const z=-.6-i*1.4;bench(p,0,z,6.6,'teal',.75)
 if(mixed){
  const line=branch(i)
  for(let j=1;j<line.length;j++)bar(p,'glass',line[j-1],line[j],.18)
  for(const joint of line.slice(1,-1))oval(p,'glass',...joint,.18,.18,.18)
  cyl(p,'steel',-3.25,1.32,line[0][2],.41,1.1)
  ring(p,'brass',-3.25,1.87,line[0][2],.39,.045).rotation.x=Math.PI/2
  continue
 }
 const path=Array.from({length:25},(_,n)=>tubePoint(i,-1.30+1.55*n/24))
 pipe(p,'glass',path,.18);cyl(p,'steel',-3.25,1.32,z,.41,1.1);ring(p,'brass',-3.25,1.87,z,.39,.045).rotation.x=Math.PI/2
 cyl(p,'glass',2.55,1.22,z,.26,.84)}
 if(mixed){
  const [x,,z]=spout
  cyl(p,'teal',1.98,1.13,-1.64,.13,.77)
  cyl(p,'brass',1.98,1.36,-1.64,.245,.1)
  cyl(p,'glass',1.98,1.60,-1.64,.23,.41)
  cyl(p,'steel',1.98,1.83,-1.64,.24,.07)
  bar(p,'glass',[1.98,1.60,-1.64],[x,1.60,-1.64],.15)
  bar(p,'glass',[x,1.60,-1.64],[x,1.60,z],.15)
  for(const zz of [-1.64,z])oval(p,'brass',x,1.60,zz,.17,.17,.17)
  cyl(p,'steel',x,1.43,z,.09,.37)
  cyl(p,'teal',x,1.25,z,.115,.08)
  for(const zz of [-1.55,-.57]){
   bar(p,'iron',[x+.23,.75,zz],[x+.23,1.6,zz],.042)
   bar(p,'iron',[x+.23,1.6,zz],[x+.15,1.6,zz],.042)
   ring(p,'brass',x,1.60,zz,.16,.026)
  }
  ring(p,'#68b635',3.11,.224,1.57,.408,.052).rotation.x=Math.PI/2
 }
 bench(p,-2.7,-3.62,2.7,'oak',.61)}
}
export function buildGround(p,k,id){
 const wet=waters.includes(k),material=wet?'water':['curtain','domino','carousel'].includes(k)?'oak':k==='crop'?'sage':'concrete'
 const sizes={forklift:[11,8.1],rack:[10.5,7.3],lift:[10,7.3],parcel:[10.8,7.8],traffic:[11.3,8.6],walkway:[11.4,7.0],crop:[10.4,7.5],curtain:[9.4,7.6],domino:[9.2,7.8],tracer:[9.5,7.35]}
 const [w,d]=sizes[k]??[10.8,8.2],supports=[]
 if(k==='carousel'){supports.push(cyl(p,'wood',0,-.13,-.3,5.15,.26,5.15,48))}
 else if(k==='lift'){
  supports.push(slab(p,'iron',0,0,w,d,-.91))
  // Open recessed lift wells, with separate slabs around each shaft.
  for(const [z,x] of [[-.2,-1.3],[-1.85,1.3]]){
   for(const [l,r] of [[-w/2,x-.82],[x+.82,w/2]])slab(p,'concrete',(l+r)/2,z,r-l,1.05)
   slab(p,'concrete',0,z-.80,w,.55)
   for(const dx of signs)bar(p,'steel',[x+dx*.44,-.86,z],[x-dx*.44,-.39,z],.06)}
  slab(p,'concrete',0,2.12,w,3.60);slab(p,'concrete',0,-3.37,w,1.1)
 }else supports.push(slab(p,material,0,0,w,d,wet?-.34:0))
 if(wet){supports.push(slab(p,'concrete',0,2.12,10.8,4.22));slab(p,'sage',0,-3.8,10.8,.64,-.14)}
 builders[k](p,id);station(p,k)
 return supports
}
