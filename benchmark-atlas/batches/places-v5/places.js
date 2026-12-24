import {group,box,cyl,bar,oval,ring} from '../../assets/kit'
const sides=[-1,1]
function foot(p,x,z,w=.32){box(p,'steel',x,.044,z,w,.085,w);for(const dx of sides)cyl(p,'iron',x+dx*w*.33,.098,z,.027,.025,.027,6)}
function column(p,x,z,h,m='teal'){foot(p,x,z);box(p,m,x,h/2,z,.14,h,.16)}
function eave(p,x,z,w,d,h,material){
 for(const dx of sides)for(const dz of sides){
  const a=x+dx*(w/2-.12),b=z+dz*(d/2-.10);column(p,a,b,h)
  bar(p,'steel',[a,h-.47,b],[a-dx*.37,h-.06,b],.045)
 }
 box(p,material,x,h,z,w,.14,d);box(p,'iron',x,h-.10,z+d/2,w,.16,.07)
}
function sill(p,x,z,w,h,m='oak'){box(p,m,x,h,z,w,.12,.38,.025);box(p,'iron',x,h-.10,z+.14,w-.06,.08,.045)}
function grille(p,x,y,z,w,h){box(p,'iron',x,y,z,w,h,.075);for(let n=0;n<6;n++)box(p,'steel',x,y-h*.38+n*h*.15,z+.046,w*.86,.037,.035)}
function hoop(p,m,x,y,z,r,t=.033){return ring(p,m,x,y,z,r,t)}
function pad(p,x,z,w,d){box(p,'concrete',x,.007,z,w,.015,d)}
function stripe(p,x,z,w,d){box(p,'brass',x,.022,z,w,.016,d)}
function drum(p,x,z,r,h,m='teal'){cyl(p,m,x,h/2,z,r,h,r,16);for(const y of [.12,h-.10])cyl(p,'steel',x,y,z,r+.018,.054,r+.018,16)}
const build={
 forklift(p){
  // The clerestory spans the receiving doors, leaving the crossing free.
  for(const x of [-.9,1.7,4.30]){column(p,x,-3.67,2.95);bar(p,'brass',[x,2.34,-3.67],[x,2.83,-2.99],.056)}
  for(let j=0;j<3;j++){const x=.02+j*1.76
   const roof=box(p,'teal',x,2.98,-3.48,1.82,.12,1.12);roof.rotation.z=.20
   box(p,'lake',x-.85,2.98,-3.48,.07,.32,1.10)}
  for(const x of [.75,2.96]){stripe(p,x,.72,1.27,.10);for(const dx of sides)box(p,'rubber',x+dx*.69,.52,-3.53,.13,.89,.16)}
  for(const x of [-4.35,-3.18,-1.88])foot(p,x,.70)
 },
 rack(p){
  // Return frame ties the two rail ends together, with removable access covers.
  for(const z of [-2.25,.22]){column(p,-3.94,z,2.18);column(p,3.98,z,2.18)
   for(const x of [-3.94,3.98])grille(p,x,.48,z,.47,.48)}
  for(const x of [-3.94,3.98]){box(p,'orange',x,2.18,-1.02,.24,.22,2.77)
   bar(p,'teal',[x,.2,-2.24],[x,2.06,.18],.06)}
  for(const z of [-2.14,-.51])for(let j=0;j<9;j++){const x=-3.45+j*.84;box(p,'iron',x,.045,z,.19,.065,.49);cyl(p,'brass',x,.102,z,.045,.033,.045,6)}
 },
 lift(p){
  for(const [x,z] of [[-1.30,-.2],[1.30,-1.85]]){
   for(const dx of sides){column(p,x+dx*.88,z-.55,2.87)
    box(p,'steel',x+dx*.88,1.46,z-.44,.07,2.66,.07)}
   box(p,'marine',x,2.81,z-.55,1.94,.27,.32)
   cyl(p,'brass',x,2.95,z-.55,.20,.71).rotation.z=Math.PI/2
   for(const dx of sides)bar(p,'rubber',[x+dx*.35,2.88,z-.59],[x+dx*.35,.16,z-.59],.024)
   for(let j=0;j<5;j++)box(p,'brass',x-.56+j*.28,.036,z+.59,.14,.02,.08)
  }
 },
 parcel(p){
  for(const [x,z] of [[-2.66,-2.65],[-2.66,1.40],[3.46,-.6]]){
   for(const dz of sides){foot(p,x,z+dz*.36,.25);box(p,'teal',x,.39,z+dz*.36,.12,.69,.12)}
   box(p,'iron',x,.62,z,.24,.16,.92);cyl(p,'steel',x,.73,z,.105,.77).rotation.x=Math.PI/2
  }
  for(const x of [.56,1.35]){box(p,'teal',x,1.30,-.04,.72,.83,.13,.045);grille(p,x,1.24,.038,.49,.36)}
  drum(p,1.42,-1.15,.22,.68);bar(p,'steel',[1.42,.58,-1.14],[.67,.58,-.66],.067)
 },
 traffic(p){
  for(const [x,w] of [[-2.54,3.68],[2.43,2.89]]){
   box(p,'marine',x,.16,-3.14,w,.30,.16)
   for(const dx of sides){column(p,x+dx*w*.47,-3.05,2.16);bar(p,'wood',[x+dx*w*.47,1.65,-3.02],[x+dx*w*.47,2.05,-2.48],.045)}
   for(let j=0;j<9;j++){const xx=x+(j-4)*w/9,m=j%2?'linen':'clay'
    const canopy=box(p,m,xx,2.12,-2.83,w/9,.09,.90);canopy.rotation.x=.19;box(p,m,xx,1.96,-2.39,w/9,.20,.06)}
   sill(p,x,-3.04,w*.76,.88)
  }
  for(let j=0;j<13;j++){const x=-4.6+.75*j;if(Math.abs(x-.75)>.8&&Math.abs(x-2.96)>.8)box(p,'concrete',x,.06,.68,.70,.12,.22)}
 },
 walkway(p){
  for(const x of [-4.18,.02,4.18]){column(p,x,-3.58,2.96);box(p,'marine',x,2.89,-2.26,.18,.24,2.72);bar(p,'steel',[x,2.13,-3.58],[x,2.81,-2.64],.06)}
  for(const z of [-3.5,-2.7,-1.9,-1.1])box(p,'teal',0,3.04,z,8.60,.12,.17)
  for(const z of [-.20,-1.85]){for(const x of [-3.78,3.8]){box(p,'steel',x,.14,z,.60,.15,.89);for(let j=0;j<8;j++)box(p,'iron',x-.22+j*.062,.228,z,.025,.02,.73)}}
  grille(p,-1.62,1.12,.206,.94,.55)
 },
 crate(p){
  for(const z of [-3.18,.09]){box(p,'concrete',.18,.10,z,1.92,.55,.57)
   for(const dx of sides){box(p,'iron',.18+dx*.70,1.56,z,.28,.17,.38);bar(p,'teal',[.18+dx*.70,1.59,z],[.18+dx*.70,2.44,z],.066)}}
  for(const x of [1.30,2.85]){const winch=group(p,x+.35,0,.55)
   for(const dx of sides){box(winch,'iron',dx*.18,.42,0,.07,.62,.43);foot(winch,dx*.18,0,.24)}
   cyl(winch,'oak',0,.62,0,.22,.37).rotation.z=Math.PI/2
   for(let j=0;j<6;j++)hoop(winch,'linen',-.14+j*.055,.62,0,.19,.020).rotation.y=Math.PI/2
  }
 },
 ferry(p){
  const x=-3.56,z=2.87
  for(const dx of sides){column(p,x+dx*.81,z+.74,2.28);column(p,x+dx*.81,z-.73,2.28)
   const leaf=box(p,'teal',x+dx*.51,2.47,z,1.17,.14,1.91);leaf.rotation.z=-dx*.32}
  box(p,'brass',x,2.68,z,.16,.10,1.93)
  for(const px of [-2.35,1.90])for(const pz of [-1.82,-.52]){
   const peg=group(p,px-.59,0,pz);foot(peg,0,0,.31);cyl(peg,'iron',0,.23,0,.11,.38);cyl(peg,'brass',0,.43,0,.16,.065)
   hoop(peg,'linen',0,.17,0,.143,.030).rotation.x=Math.PI/2}
 },
 transfer(p){
  for(const x of [-3.2,3.3]){
   drum(p,x,.34,.34,.53,'iron')
   for(let j=0;j<4;j++){const z=.30-j*.66
    bar(p,'brass',[x,2.98,z],[x,2.52,z-.61],.045)
    bar(p,'iron',[x,2.52,z-.61],[x,2.98,z-.61],.035)}
   bar(p,'brass',[x,2.52,.30],[x,2.52,-2.32],.055)
   cyl(p,'steel',x,2.70,-2.18,.18,.18).rotation.z=Math.PI/2
  }
  for(let j=0;j<12;j++)box(p,'wood',-4+j*.68,-.04,.11,.63,.22,.17)
 },
 crop(p){
  for(const x of [-4.40,-2.20,0,2.20,4.40]){
   foot(p,x,-3.4);bar(p,'steel',[x,2.79,-3.40],[x,2.79,.99],.04)
   for(const dz of sides)bar(p,'teal',[x,2.81,-1.2+dz*.88],[x,3.60,-1.2],.033)}
  for(const x of [-1.62,1.62]){
   for(const dx of sides)box(p,'oak',x+dx*.81,.42,-1.70,.085,.11,3.8)
   for(let j=0;j<6;j++)bar(p,'linen',[x,1.42,-3.22+j*.51],[x+.18,.50,-3.22+j*.51],.021)
  }
  for(const dx of sides){column(p,3.66+dx*.56,1.64,1.13)}
  sill(p,3.66,1.64,1.42,1.13)
  for(let j=0;j<4;j++)box(p,'wood',3.66,.28+j*.13,1.66,1.08,.085,.64)
 },
 carousel(p){
  for(let j=0;j<20;j++){const a=j*Math.PI/10,x=2.54*Math.cos(a),z=-1.18+2.54*Math.sin(a)
   const fascia=box(p,j%2?'clay':'porcelain',x,2.46,z,.80,.27,.10);fascia.rotation.y=Math.PI/2-a
   oval(p,'brass',x,2.31,z,.076,.078,.076)
  }
  cyl(p,'brass',0,3.02,-1.18,.22,.36,.07,12);oval(p,'lit',0,3.24,-1.18,.12,.14,.12)
  for(let j=0;j<24;j++){const a=j*Math.PI/12
   bar(p,'brass',[.80*Math.cos(a),.226,-1.18+.80*Math.sin(a)],[2.45*Math.cos(a),.226,-1.18+2.45*Math.sin(a)],.011)}
 },
 bottle(p){
  for(const x of [-.98,.02,1.11]){
   for(const z of [-3.43,-2.08]){box(p,'concrete',x,.27,z,.23,.74,.25);box(p,'oak',x,.77,z,.37,.14,.36)}
   for(const dx of [-.094,.094])box(p,'wood',x+dx,.85,-2.65,.056,.14,1.53)
   for(const z of [-3.13,-2.65,-2.17])box(p,'steel',x,.87,z,.245,.087,.052)
  }
  for(const z of [-.47,-2.23]){column(p,-2.78,z,.96);box(p,'steel',-2.78,.96,z,.28,.14,.25)}
  bar(p,'oak',[-2.78,.96,-2.23],[-2.78,.96,-.47],.074)
  for(const x of [2.13,2.60])foot(p,x,.38,.23)
 },
 curtain(p){
  for(const x of [-1.45,1.45]){
   for(const dx of sides){box(p,'oak',x+dx*1.16,.98,-.26,.20,1.96,.28)
    box(p,'porcelain',x+dx*1.16,.13,-.26,.25,.25,.33)
    bar(p,'brass',[x+dx*1.10,1.91,-.31],[x+dx*1.10,1.97,-.16],.043)}
   box(p,'wood',x,2.07,-.22,2.58,.18,.34,.025)
   box(p,'clay',x,.32,-.65,2.39,.63,.34);sill(p,x,-.60,2.57,.66)
   for(const dx of sides)box(p,'oak',x+dx*.56,.33,-.45,.98,.43,.05,.025)
  }
  box(p,'wood',0,.12,-3.32,8.58,.24,.18)
 },
 domino(p){
  for(const z of [-2.55,1.37]){const end=group(p,2.60,0,z);foot(end,0,0,.37)
   box(end,'teal',0,.42,0,.19,.84,.19);box(end,'oak',0,.83,0,.84,.12,.48)
   hoop(end,'brass',0,1.06,0,.20,.042)}
  for(const x of [-2.45,-1.55,-.65]){box(p,'iron',x,.69,-.22,.47,.14,.065)
   for(const dx of sides)cyl(p,'brass',x+dx*.15,.775,-.28,.032,.023,.032,6)}
  for(const x of [.06,1.28]){foot(p,x,-1.55,.20);box(p,'brass',x,1.55,-1.55,.21,.05,.20)}
 },
 tracer(p){
  for(const z of [-.94,-2.34]){
   const x=-3.25;for(const dx of sides){column(p,x+dx*.38,z,.88)}
   cyl(p,'teal',x,1.88,z,.42,.08,.37,18);cyl(p,'brass',x,2.05,z,.12,.31,.12,12)
   bar(p,'steel',[x,2.18,z],[x+.54,2.18,z],.075)
   bar(p,'steel',[x+.54,2.18,z],[x+.54,1.04,z],.074)
   for(const xx of [-2.1,-.78,.98]){hoop(p,'brass',xx,.98,z,.22,.031).rotation.y=Math.PI/2;box(p,'iron',xx,.84,z,.12,.22,.32)}
   const handle=hoop(p,'clay',1.55,1.19,z,.14,.034);handle.rotation.x=Math.PI/2
   bar(p,'steel',[1.55,.87,z],[1.55,1.2,z],.036)
  }
 }
}
export function dress(p,kind,targets,id){
 serviceOpenings(p);build[kind](p)
 // The sliding panels need an unobstructed reveal; keep the rigid jambs at the sides.
 if(id!=='39-L2'){operatorFaces(p,kind);finishes(p,kind)}
 targets.forEach((g,i)=>equipment(kind,g,i))}

// Operational faces. All are mounted on the corresponding machine or bank;
// the same surfaces render in both eyes and do not read the clock or seed.
function operatorFaces(p,k){
 const plate=(m,x,y,z,w,h,d)=>box(p,m,x,y,z,w,h,d)
 switch(k){
 case 'rack':
  plate('teal',-.31,1.10,.44,1.83,1.55,.075);grille(p,-.39,.98,.50,.93,.46)
  plate('oak',1.65,1.12,.43,1.31,1.67,.09)
  break
 case 'lift':
  for(const [x,z] of [[-1.3,.44],[1.3,-1.10]]){
   for(const s of sides){plate('iron',x+s*.77,.73,z,.13,1.44,.25);plate('brass',x+s*.77,1.44,z,.19,.10,.27)}
  }
  break
 case 'parcel':
  plate('teal',.19,1.052,.53,1.18,.798,.08)
  plate('teal',-.77,1.18,-1.03,.99,.62,.08)
  for(const x of [-1.21,-.33])plate('steel',x,.92,-1.03,.06,.53,.14)
  for(const x of [-.36,.74])column(p,x,.52,1.43)
  grille(p,.19,1.11,.58,.60,.30)
  break
 case 'walkway':
  // The terminal side of the mezzanine faces the open rails, not the walkway.
  plate('teal',-.27,.81,.19,2.13,1.60,.09)
  grille(p,-.64,1.0,.25,.66,.50)
  break
 case 'crate':
  // Reinforced downstream bridge abutment with flood rub strip.
  plate('concrete',.05,.67,.00,2.52,1.52,.26);plate('oak',.05,1.43,0,2.64,.13,.33)
  for(const x of [-.86,.88])plate('iron',x,.57,.151,.17,1.18,.08)
  break
 case 'ferry':
  for(const x of [-1.44,-.79]){plate('oak',x,.95,1.05,.66,1.88,.08);sill(p,x,1.06,.70,1.91)}
  break
 case 'transfer':
  plate('marine',-.16,.91,.25,3.15,1.78,.12)
  sill(p,-.16,.27,3.23,1.82,'steel')
  for(const x of [-1.10,.75]){grille(p,x,1.12,.34,.61,.44);hoop(p,'brass',x,.81,.35,.15)}
  break
 case 'crop':
  // Leaf screens live on the inner faces of the two beds; the outside
  // aisles used for harvesting remain open.
  for(const s of sides){
   for(let n=0;n<6;n++){const z=-2.68+n*.47
    bar(p,'wood',[s*.94,.42,z],[s*.94,1.59,z],.037)
    oval(p,'leaf',s*.96,1.18,z,.11,.34,.29)}
  }
  break
 case 'carousel':{
  const drum=group(p)
  for(let j=0;j<10;j++){const a=j*Math.PI/5
   const panel=box(drum,j%2?'wood':'clay',1.09*Math.sin(a),1.06,-1.18+1.09*Math.cos(a),.71,1.90,.12)
   panel.rotation.y=a}
  break}
 case 'bottle':
  plate('concrete',.07,.40,-1.97,2.10,1.11,.14)
  for(const x of [-1.54,.44,1.11])plate('wood',x,.48,-1.87,.17,1.05,.12)
  break
 case 'curtain':
  for(const x of [-.49,2.41]){
   plate('wood',x,.99,.03,1.03,1.98,.14)
   for(const dx of sides)plate('oak',x+dx*.41,.99,.115,.055,1.75,.040)
  }
  break
 case 'tracer':
  for(const z of [-.94,-2.34]){
   plate('porcelain',.04,1.24,z+.27,2.46,.86,.10)
   for(const x of [-1.10,1.18])plate('teal',x,1.24,z+.34,.11,.91,.16)
   grille(p,.34,1.25,z+.34,.82,.35)
  }
  break
 }
}

function equipment(kind,g,i){
 switch(kind){
 case 'forklift':
  // Overhead guard and telescopic mast rise above the loaded pallet.
  for(const x of [-.46,.33])for(const z of [-.25,.25])bar(g,'iron',[x,.44,z],[x,1.91,z],.046)
  box(g,'orange',-.06,1.94,0,.99,.12,.70,.024)
  for(const z of [-.19,.19])box(g,'steel',.59,1.21,z,.073,2.01,.061)
  bar(g,'iron',[.59,2.17,-.24],[.59,2.17,.24],.055)
  box(g,'rubber',-.21,.79,0,.35,.095,.38)
  break
 case 'traffic':
  for(const z of [-.29,.29]){
   box(g,'lake',-.13,.62,z,.39,.15,.017)
   box(g,'porcelain',.54,.39,z*.72,.031,.092,.12)
  }
  if(i)box(g,'linen',-.36,.83,0,.58,.58,.62,.036)
  break
 case 'rack':
  for(const x of [-.39,.39])for(const z of [-.24,.24])cyl(g,'iron',x,.091,z,.09,.080).rotation.x=Math.PI/2
  for(const x of [-.43,.43])bar(g,'teal',[x,.24,-.25],[x,1.20,.25],.036)
  break
 case 'lift':case 'walkway':
  if(kind==='walkway'){
   for(const x of [-.58,.58])bar(g,'steel',[x,.18,-.27],[x,1.03,-.27],.046)
   bar(g,'brass',[-.58,1.03,-.27],[.58,1.03,-.27],.055)
  }
  for(const x of [-.56,.56]){box(g,'iron',x,.115,.38,.105,.15,.065);box(g,'brass',x,.19,.38,.14,.035,.075)}
  break
 case 'parcel':case 'crate':
  for(const x of [-.28,.28])box(g,'wood',x,.038,0,.095,.076,.53)
  break
 case 'ferry':case 'transfer':
  for(const z of [-.31,.31]){bar(g,'linen',[-.52,.26,z],[.52,.26,z],.032)
   for(const x of [-.44,.44])cyl(g,'brass',x,.34,z,.045,.15)}
  break
 case 'carousel':
  for(const z of [-.18,.18]){bar(g,'brass',[-.08,.52,z],[-.10,.22,z],.019);hoop(g,'brass',-.10,.19,z,.056,.016)}
  break
 case 'bottle':
  cyl(g,'linen',0,.27,0,.174,.13,.174,12)
  break
 case 'curtain':
  for(let j=0;j<4;j++)hoop(g,'brass',-.28+j*.19,1.54,0,.063,.016)
  break
 }
}
export function cartLoad(cart,k){
 if(!['forklift','traffic','lift'].includes(k))return
 const m=k==='traffic'?'sage':k==='lift'?'teal':'oak'
 box(cart,m,0,.99,0,.77,.41,.72,.024)
 for(const x of [-.28,.28]){box(cart,'brass',x,1.206,0,.052,.024,.74);box(cart,'brass',x,.82,.37,.052,.78,.022)}
}

// Strip doors divide cold freight from the receiving bays. The lift uses
// hinged landing gates. Both open with the actual crossing, in world space.
export function movingFittings(scene,k){
 if(!['forklift','lift'].includes(k))return null
 if(k==='forklift'){
  box(scene,'linen',-1.10,1.12,.10,1.80,2.23,.13)
  box(scene,'teal',-1.10,.43,.18,1.80,.16,.045)
  box(scene,'iron',1.85,1.12,.10,.28,2.23,.15)
 }
 const gates=[]
 const lanes=k==='forklift'?[[.75,.10],[2.96,.10]]:[[-1.30,-.13],[1.30,-2.16]]
 for(const [x,z] of lanes){
  const width=k==='forklift'?1.95:1.44,height=k==='forklift'?2.29:1.18
  const offset=k==='lift'&&x>0?.44:0
  for(const s of sides){
   const px=x+s*width/2
   box(scene,'teal',px,offset+height/2,z,.10,height,.14)
   const pivot=group(scene,px,offset,z)
   if(k==='forklift'){
    for(let j=0;j<5;j++){const u=(j+.50)*width/10
     box(pivot,j%2?'linen':'sage',-s*u,height/2+.10,0,width/10+.003,height-.18,.045)
     box(pivot,'rubber',-s*u,.47,.025,width/10,.11,.025)}
   }else{
    box(pivot,'iron',-s*width/4,height/2+.13,0,width/2,.94,.09)
    for(const y of [.27,.88])box(pivot,'brass',-s*width/4,y,.062,width/2-.06,.052,.026)
   }
   gates.push({pivot,x,s})
  }
  if(k==='forklift')box(scene,'marine',x,height,z,width+.25,.17,.27)
 }
 return f=>{for(const {pivot,x,s} of gates){
  const opening=f.stroke?.a==='act'&&Math.abs(f.x-x)<1.05?Math.min(1,f.stroke.f*5):0
  pivot.rotation.y=s*opening*1.48
 }}
}

function finishes(p,k){
 const block=(...args)=>box(p,...args)
 switch(k){
 case 'traffic':
  // Shop glazing, window reveals and a delivery awning on the loading side.
  for(const [x,w] of [[-2.54,3.68],[2.43,2.89]]){
   block('teal',x,1.29,-3.06,w*.74,.82,.13);for(const dx of [-.25,0,.25])block('oak',x+w*dx,1.29,-2.97,.055,.82,.06)
   for(let j=0;j<4;j++){block('wood',x-.65+j*.43,.96,-2.91,.39,.20,.28);oval(p,j%2?'leaf':'orange',x-.65+j*.43,1.07,-2.90,.13,.073,.10)}
  }
  // Front return of the parked delivery van and its opaque rear door.
  block('linen',-.66,1.03,.05,.09,1.68,.91)
  for(const y of [.53,1.34])block('steel',-.60,y,.05,.05,.047,.70)
  break
 case 'bottle':
  // Narrow wall toward the operator, wide open inspection face toward Full.
  for(const x of [-2.7,2.75]){drum(p,x,.60,.20,.45,'wood');hoop(p,'linen',x,.42,.60,.21,.031).rotation.x=Math.PI/2}
  break
 case 'crop':
  for(let j=0;j<4;j++){const x=-3.3+2.2*j
   const pane=block('glass',x,3.28,-2.33,2.13,.035,2.32);pane.rotation.x=-.38}
  for(const x of [-1.62,1.62]){block('teal',x,1.57,-1.69,.052,.071,3.45)
   for(let j=0;j<8;j++)bar(p,'linen',[x,1.56,-3.20+j*.42],[x+.32,.49,-3.20+j*.42],.019)}
  block('oak',3.72,1.12,1.63,1.35,.11,.77)
  for(const z of [1.3,1.95])block('teal',3.72,1.21,z,1.36,.095,.055)
  break
 case 'carousel':{
  // Curved outer cheek of the pickup booth beside the left approach.
  const wing=group(p,-1.16,0,1.18);wing.rotation.y=-.44
  box(wing,'clay',0,1.18,0,1.55,2.32,.11)
  for(const dx of sides){box(wing,'oak',dx*.74,1.19,0,.11,2.38,.18);foot(wing,dx*.74,0,.24)}
  box(wing,'porcelain',0,2.37,0,1.67,.11,.29)
  for(const x of [-2.39,2.39]){
   foot(p,x,1.85);box(p,'clay',x,1.06,1.85,.11,2.05,.11)
   oval(p,'brass',x,2.14,1.85,.11,.17,.11)}
  break
 }
 case 'curtain':
  // Solid meeting stiles and a recessed aperture between the two cabinets.
  for(const x of [-.93,1.96]){block('oak',x,1.0,.32,1.20,2.03,.13)
   for(const y of [.21,1.78])block('brass',x,y,.392,.32,.055,.036)}
  break
 case 'rack':
  // Side jamb of the unloading aperture, with bolt heads on the operator side.
  block('teal',-1.24,1.09,.44,.48,1.65,.087)
  for(const y of [.42,1.05,1.73]){const b=cyl(p,'brass',-1.28,y,.50,.037,.023,.037,6);b.rotation.x=Math.PI/2}
  break
 case 'domino':
  for(const x of [-2.73,-.93]){column(p,x,-2.99,1.79);bar(p,'iron',[x,1.78,-2.99],[x,1.78,-2.58],.05)}
  block('wood',-1.83,1.80,-2.80,2.10,.11,.54)
  for(let j=0;j<7;j++){block('porcelain',-2.64+j*.26,1.98,-2.80,.14,.28,.25)}
  break
 case 'tracer':
  for(const z of [-.94,-2.34]){
   for(const x of [-1.57,-.15,1.14]){
    block('steel',x,1.29,z+.36,.09,.98,.11)
    const flange=cyl(p,'brass',x,.86,z+.42,.04,.022,.04,6);flange.rotation.x=Math.PI/2}
  }
  break
 }
}

// Retain the load-bearing footprint and use the open inspection side of each
// installation. task support meshes are captured before the visual shell.
function serviceOpenings(p){
 const fixtures=[]
 p.traverse(o=>{if(o.userData.viewPart)fixtures.push(o)})
 for(const o of fixtures)switch(o.userData.viewPart){
 case 'inspection-pier':
  o.scale.x=.19;o.position.x-=.57
  box(p,'concrete',1.01,.54,-3.20,.21,2.35,.42)
  box(p,'concrete',.31,1.52,-3.20,1.65,.36,.47)
  break
 case 'drive-side':o.scale.set(.80,.61,.10);o.position.set(.32,1.00,-.04);break
 case 'drive-lid':
  o.scale.set(.76,.09,.57);o.position.set(.29,1.49,-.43)
  for(const dx of [-.28,.85])bar(p,'steel',[dx,.80,-.77],[dx,1.49,-.77],.034)
  break
 case 'mezzanine-side':o.scale.y=1.32;o.position.y=.66;break
 case 'van-body':
  o.scale.y=.81;o.position.y=.63
  box(p,'porcelain',-1.68,1.62,.05,2.15,.11,.80)
  for(const x of [-2.69,-.67])box(p,'iron',x,1.28,.05,.085,.65,.82)
  break
 case 'carousel-core':o.scale.y=.73;o.position.y=.695;break
 case 'culvert-wall':
  if(o.position.x<-.5){o.position.x=-1.22;o.scale.x=.95}
  break
 }
}
