import {T,group,box,cyl,bar,oval,pipe,ring,plate,pot,crate,bench,mat} from './kit'
export function floor(p,m='wood',w=12,d=8){
 box(p,'marine',0,-.32,0,w+.16,.52,d+.16,.10)
 box(p,'brass',0,-.12,0,w+.09,.05,d+.09)
 for(let j=0;j<12;j++)for(let i=0;i<4;i++){
   const step=w/4,z=(j-5.5)*d/12
   const a=-w/2+i*step,b=a+step,offset=j%2?step*.26:0
   box(p,m,(a+b)/2+offset/2,-.041,z,step-offset-.012,.08,d/12-.012)
   if(offset)box(p,m,a+offset/2,-.041,z,offset-.012,.08,d/12-.012)
 }
}
export function wall(p,m='porcelain',height=3.6){
 box(p,m,0,height/2,-3.94,12,height,.2)
 box(p,'teal',0,height-.1,-3.78,12,.16,.13)
 box(p,'wood',0,.15,-3.77,12,.3,.14)
}
function windowFrame(p,x,y,w,h){
 box(p,'lake',x,y,-3.80,w,h,.09)
 for(const dx of [-w/2,0,w/2])box(p,'milk',x+dx,y,-3.70,.078,h+.16,.1)
 for(const dy of [-h/2,0,h/2])box(p,'milk',x,y+dy,-3.69,w+.12,.07,.12)
 box(p,'oak',x,y-h/2-.08,-3.58,w+.32,.12,.36)
}
function cabinet(p,x,z,w){
 box(p,'teal',x,.52,z,w,1,1.25,.035);box(p,'porcelain',x,1.07,z,w+.05,.11,1.32,.025)
 for(const dx of [-w*.24,w*.24]){
  box(p,'oak',x+dx,.54,z+.636,w*.475,.87,.055,.02)
  box(p,'wood',x+dx,.55,z+.674,w*.385,.68,.035,.018)
  bar(p,'brass',[x+dx-.13,.84,z+.72],[x+dx+.13,.84,z+.72],.028)
 }
}
function lamps(p,xs,z,h){
 for(const x of xs){bar(p,'iron',[x,h+.73,z],[x,h,z],.025)
 cyl(p,'teal',x,h-.10,z,.38,.23,.12);cyl(p,'lit',x,h-.223,z,.32,.025)}
}
export function oven(p,d,level){
 floor(p,'oak');wall(p);windowFrame(p,1,2.46,2.65,1.56)
 for(let i=0;i<7;i++)for(let j=0;j<3;j++)box(p,i%3?'milk':'porcelain',-3.40+i*1.31,1.22+j*.26,-3.79,1.29,.245,.04)
 for(const x of [-2.8,-.9,1,2.9])cabinet(p,x,-2.96,1.89)
 for(const x of [-2.8,-1.12,3.66]){
 box(p,'wood',x,2.66,-3.46,1.52,1.28,.72,.035)
 for(const dx of [-.37,.37]){box(p,'oak',x+dx,2.66,-3.06,.71,1.19,.07,.02);bar(p,'brass',[x+dx,2.25,-3],[x+dx,2.45,-3],.023)}
 }
 const fridge=group(p,-4.87,0,-2.87)
 box(fridge,'steel',0,1.38,0,1.48,2.76,1.30,.10)
 for(const [y,h] of [[.52,.96],[1.88,1.65]]){box(fridge,'milk',0,y,.67,1.43,h,.13,.055);bar(fridge,'steel',[.53,y-.26,.81],[.53,y+.26,.81],.035)}
 box(p,'steel',1,1.14,-2.92,1.17,.06,.67,.10);box(p,'ink',1,1.172,-2.92,.96,.022,.48,.09)
 pipe(p,'steel',[[1,1.16,-3.27],[1,1.59,-3.27],[1,1.61,-3.02],[1,1.47,-3.01]],.035)
 for(let i=0;i<6;i++)cyl(p,'milk',2.12,1.15+i*.044,-2.94,.31,.035)
 pot(p,1.85,1.14,-3.18,.53)
 cabinet(p,1.57,1.27,3.74)
 box(p,'wood',1.58,1.17,1.25,1.32,.075,.69,.05)
 for(let i=0;i<3;i++)oval(p,i===2?'sage':'clay',1.25+i*.27,1.30,1.24,.13,.12,.13)
 cyl(p,'porcelain',3,1.30,1.3,.19,.32);for(let i=0;i<3;i++)bar(p,'wood',[2.94+i*.07,1.37,1.30],[2.85+i*.14,1.74,1.3],.028)
 const oven=group(p,-.75,0,-.32)
 box(oven,'teal',0,.11,0,2.46,.2,1.6,.055);box(oven,'iron',0,.91,-.62,2.40,1.66,.28,.05)
 for(const x of [-1.12,1.12])box(oven,'steel',x,.93,0,.2,1.7,1.53,.04)
 box(oven,'ink',0,.27,0,2.17,.26,1.49,.035);box(oven,'teal',0,1.72,0,2.43,.24,1.62,.04)
 box(oven,'steel',0,1.57,.72,2.28,.30,.14,.03)
 for(const x of [-.86,-.57,.71,.98]){const k=cyl(oven,'rubber',x,1.57,.84,.098,.065);k.rotation.x=Math.PI/2}
 box(oven,'lit',0,1.55,.8,.55,.10,.03);for(const x of [-.86,.86])box(oven,'lit',x,1.13,-.41,.045,.61,.06)
 for(let j=0;j<8;j++)bar(oven,'steel',[-.99,.57,-.46+j*.15],[.99,.57,-.46+j*.15],.021)
 box(oven,'iron',0,.62,.20,1.88,.065,1.04,.04)
 const loaves=group(d,-.75,.65,-.09),bread=mat('oak').clone(),secondBread=bread.clone()
 for(const x of [-.48,.46]){oval(loaves,x>0&&level===2?secondBread:bread,x,.17,0,.40,.22,.43).userData.evidence=x<0||level===2
 for(const z of [-.16,.07,.24]){const slash=oval(loaves,'porcelain',x,.352,z,.22,.024,.033);slash.rotation.y=-.29}}
 for(const x of [-.55,.55]){const r=ring(oven,'rubber',x,1.86,0,.31,.045);r.rotation.x=Math.PI/2}
 // Hinged glass door lowered onto side arms.
 const door=group(oven,0,.28,.88);door.rotation.x=-1.05
 box(door,'glass',0,.51,0,2.05,1.04,.09,.035)
 for(const x of [-1.06,1.06])box(door,'iron',x,.51,0,.09,1.09,.14)
 bar(door,'steel',[-1,1.02,.12],[1,1.02,.12],.059)
 lamps(p,[-1.6,1.7],.16,3.42);plate(p,'BAKEHOUSE','PASTRY  /  FINISHING',-2.94,3.40,-3.67,2.25)
 // Slatted mat, copper pan rail, spice jars and a cantilevered light rail.
 box(p,'linen',.18,.018,1.39,3.12,.036,.89,.04)
 for(let i=0;i<15;i++)box(p,'teal',-1.25+i*.20,.039,1.39,.035,.012,.85)
 for(const x of [-1.6,1.7])bar(p,'iron',[x,3.49,-3.78],[x,4.15,.16],.055)
 bar(p,'brass',[-1.85,4.15,.16],[1.94,4.15,.16],.045)
 for(let i=0;i<4;i++){cyl(p,'clay',-3.46+i*.33,1.30,-3.15,.13,.34);cyl(p,'oak',-3.46+i*.33,1.49,-3.15,.143,.06)}
 const kettle=group(p,-1.32,1.92,-.34);oval(kettle,'steel',0,.17,0,.26,.21,.24)
 ring(kettle,'rubber',0,.36,0,.20,.037);pipe(kettle,'steel',[[.18,.15,0],[.29,.21,0],[.36,.32,0]],.061)
 pot(p,3.05,0,2.67,1.05);box(p,'linen',2.59,.86,1.97,.31,.62,.042)
 return s=>{secondBread.color.setHSL(.095-.055*s.secondary,.49,.76-.55*s.secondary);bread.color.setHSL(.095-.055*s.u,.49,.76-.55*s.u);loaves.scale.y=.65+s.u*.7}
}
export function belt(p,x,z,w){
 const g=group(p,x,0,z)
 for(const dz of [-.60,.60]){
 box(g,'teal',0,.90,dz,w,.24,.12,.045)
 for(const dx of [-w*.41,0,w*.41]){box(g,'steel',dx,.46,dz,.13,.82,.16);box(g,'rubber',dx,.05,dz,.31,.09,.32)}
 }
 for(let i=0;i<w/.22;i++){const r=cyl(g,'steel',-w*.48+i*.22,.99,0,.089,1.12);r.rotation.x=Math.PI/2}
 for(const dx of [-w*.45,w*.45])cyl(g,'orange',dx,1.07,-.64,.07,.13)
}
function carton(p,x,y,z,w=1,accent='oak'){
 const g=group(p,x,y,z)
 box(g,'card',0,.37*w,0,w,.74*w,.83*w,.025);box(g,accent,0,.372*w,0,.15*w,.755*w,.84*w)
 box(g,'milk',w*.23,.42*w,.42*w,.23*w,.17*w,.012)
 for(let i=0;i<6;i++)box(g,'ink',(.148+i*.029)*w,.43*w,.43*w,.008*w,.093*w,.008)
 return g
}
function rack(p,x,z){
 const g=group(p,x,0,z)
 for(const dx of [-1.63,1.63])for(const dz of [-.57,.57]){box(g,'teal',dx,1.72,dz,.14,3.45,.16);box(g,'orange',dx,.19,dz,.22,.38,.23)}
 for(const y of [.25,1.48,2.65]){
 box(g,'wood',0,y,0,3.34,.13,1.25)
 box(g,'orange',0,y,.62,3.42,.13,.11)
 for(let i=0;i<3;i++)carton(g,-1.12+i*1.07,y+.08,-.04,i%2?.76:.92)
 }
 bar(g,'iron',[-1.6,.24,-.59],[1.6,3.39,-.59]);bar(g,'iron',[1.6,.24,-.59],[-1.6,3.39,-.59])
}
export function conveyor(p,d,level){
 floor(p,'concrete');wall(p,'iron',4.1)
 for(const x of [-3.65,.06,3.77])rack(p,x,-2.96)
 belt(p,-.15,.20,9.5);const branch=group(p,3.25,0,1.42);branch.rotation.y=-.84;belt(branch,0,0,3.6)
 for(const dx of [-.10,1.85])for(const dz of [-.58,1.02])box(p,'teal',dx,1.63,dz,.13,1.53,.14)
 for(const dz of [-.56,1.])box(p,'teal',.87,1.76,dz,2.08,1.30,.11,.045)
 box(p,'lake',.87,2.49,.22,2.21,.17,1.78,.05)
 for(const dx of [-.03,.34,.71,1.08,1.45,1.82])box(p,'steel',dx,2.60,.21,.054,.045,1.59)
 plate(p,'SORT  /  02','OPTICAL TRANSFER',.87,1.92,1.083,1.63)
 for(let i=0;i<2;i++)crate(p,3.8+i*.91,0,2.85,.82)
 const target=carton(d,0,1.10,.20,.9,'orange'),second=carton(d,0,1.10,.20,.65,'lake')
 // Load-out pallet, hand truck, cross-braced dock and cable trays.
 for(let i=0;i<5;i++)box(p,'oak',4.12+(i-2)*.23,.09,2.84,.17,.14,1.36)
 for(const x of [-4.55,-1.22,2.22,5.12]){
   box(p,'steel',x,3.99,-2.1,.11,.12,3.0)
   box(p,'lit',x,3.89,-1.38,.22,.07,1.17)
 }
 const truck=group(p,-2.92,0,2.30);truck.rotation.y=.38
 for(const dx of [-.32,.32]){const r=cyl(truck,'rubber',dx,.16,0,.16,.10);r.rotation.z=Math.PI/2
 bar(truck,'orange',[dx,.20,0],[dx,1.38,-.22],.044)}
 bar(truck,'rubber',[-.32,1.38,-.22],[.32,1.38,-.22],.051);box(truck,'steel',0,.18,.22,.75,.07,.60)
 carton(truck,0,.23,.16,.62)
 target.userData.evidence=true;second.userData.evidence=level===2
 const paddle=group(d,2.24,1.22,.18);box(paddle,'orange',.47,0,0,.96,.28,.08,.025)
 return s=>{target.position.x=-4.3+8.7*s.u;second.position.x=-4.4+8.7*s.secondary;paddle.rotation.y=s.engaged?-.78:0}
}
function pier(p,x,z,w,d,h=1.02){
 for(const dx of [-w*.4,w*.4])for(const dz of [-d*.40,d*.40]){cyl(p,'wood',x+dx,h*.48,z+dz,.15,h+1);ring(p,'iron',x+dx,.66,z+dz,.155,.028).rotation.x=Math.PI/2}
 for(let i=0;i<Math.ceil(w/.30);i++)box(p,'oak',x-w/2+(i+.5)*w/Math.ceil(w/.30),h,z,w/Math.ceil(w/.30)-.015,.13,d)
}
function shed(p,x,z){
 const g=group(p,x,0,z)
 box(g,'teal',0,1.99,0,3.55,2.05,1.97)
 for(let i=0;i<18;i++)box(g,'lake',-1.68+i*.199,2,.996,.038,2.0,.035)
 for(const side of [-1,1]){const r=box(g,'iron',side*.91,3.19,0,1.99,.15,2.25);r.rotation.z=-side*.23}
 box(g,'wood',.71,1.85,1.04,.91,1.53,.07);plate(g,'HARBOUR','TIDE OFFICE',-.57,2.43,1.055,1.62)
}
export function dock(p,d){
 box(p,'marine',0,-.32,0,12.16,.52,8.16,.1);box(p,'water',0,-.07,0,12,.16,8,.045)
 for(let i=0;i<57;i++){const x=(i*79%113)/10-5.55,z=(i*37%73)/10-3.5
   const wave=oval(p,i%3?'#72adb0':'#abd0c5',x,.015,z,.11+(i%5)*.07,.009,.027);wave.rotation.y=-.28}
 pier(p,0,-2.76,11.8,2.16);shed(p,-2.9,-2.83)
 pier(p,2.84,.2,1.72,4.35);pier(p,3.82,2.66,3.6,.99)
 for(const [x,z] of [[3.65,2.2],[3.65,-.1],[3.65,-2.15],[-1.4,-1.8],[-3.3,-1.8]]){
 cyl(p,'wood',x,1.17,z,.13,1.72);cyl(p,'milk',x,2.00,z,.141,.17)}
 pipe(p,'linen',[[3.65,1.86,2.2],[3.65,1.55,1],[3.65,1.86,-.1],[3.65,1.56,-1],[3.65,1.86,-2.15]],.034)
 const float=group(d,.62,0,.46)
 for(const z of [-.53,.53]){const buoy=cyl(float,'marine',0,-.25,z,.25,2.65);buoy.rotation.z=Math.PI/2}
 for(let i=0;i<10;i++)box(float,'oak',-1.26+i*.28,0,0,.26,.14,1.47)
 for(const x of [-1.20,1.20])for(const z of [-.59,.59])cyl(float,'teal',x,.19,z,.065,.38)
 for(let i=0;i<11;i++)box(p,i%2?'milk':'orange',1.83,.20+i*.13,-.27,.14,.13,.12)
 crate(p,2.26,1.10,-2.89,.91);crate(p,3.30,1.10,-2.84,.8)
 const boat=group(p,-2.58,0,1.08);boat.rotation.y=-.62
 oval(boat,'teal',0,.25,0,1.68,.35,.68);oval(boat,'oak',0,.42,0,1.49,.19,.54)
 for(const x of [-.73,0,.78])box(boat,'wood',x,.58,0,.20,.08,.93)
 ring(p,'orange',-1.72,1.99,-1.81,.34,.087)
 const bow=new T.Shape();bow.moveTo(-1.67,0);bow.bezierCurveTo(-1.12,.67,.93,.80,1.68,0);bow.bezierCurveTo(1.13,-.75,-1.05,-.69,-1.67,0)
 const hull=new T.Mesh(new T.ExtrudeGeometry(bow,{depth:.18,bevelThickness:.065,bevelSize:.05,bevelSegments:3}),mat('porcelain'))
 hull.rotation.x=-Math.PI/2;hull.position.y=.32;boat.add(hull)
 bar(boat,'wood',[-.84,.62,-.42],[.69,.62,.46],.036)
 for(let i=0;i<4;i++)ring(p,'linen',3.86,1.12+i*.041,2.60,.26-i*.022,.037).rotation.x=Math.PI/2
 for(const x of [-4.3,-3.25,-2.13])for(let j=0;j<3;j++)box(p,'steel',x+j*.14,3.13,-3.01,.035,.045,1.71)
 for(const z of [-.12,1.07]){bar(float,'steel',[-1.08,.36,z-.43],[1.08,.36,z-.43],.033)}
 float.userData.evidence=true
 return s=>{float.rotation.z=s.tilt??0;float.position.y=.99+.52*s.height;boat.position.y=.095*s.height}
}
