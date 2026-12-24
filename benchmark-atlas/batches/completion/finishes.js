import {enabled} from '../../style-review/range'
// Per-place secondary architecture. Service aisles and clearances are kept clear.
import {pot,pipe} from '../../assets/kit'
import {group,box,cyl,bar,oval,ring,crate,footing,counter,basin,vessel,rack,rail,glazed,chute,gear,wheel,awning,tree,walkway} from './fittings'
export function finishes(p,w,prep){
 const k=w.family
 function tiles(x,z,n,m,dx=.43){for(let j=0;j<n;j++)box(p,m,x+j*dx,.026,z,dx-.014,.035,.63,.009)}
 function dial(x,y,z){cyl(p,'steel',x,y,z,.105,.06).rotation.x=Math.PI/2;bar(p,'brass',[x,y,z+.04],[x+.055,y+.05,z+.04],.017)}
 function partsTray(x,y,z,parent=p){box(parent,'steel',x,y,z,.58,.07,.36,.022);for(let j=0;j<4;j++)cyl(parent,'brass',x-.19+j*.12,y+.06,z,.042,.076,.04,8)}
 switch(k){
 case 'milk':
  // Matte teal enamel fronts, a recessed toe kick, and a warm wood work edge.
  for(let j=0;j<6;j++){
   const x=-2.55+j*.84
   box(p,'teal',x,.50,-.50,.81,.64,.075,.03)
   bar(p,'steel',[x-.14,.72,-.446],[x+.14,.72,-.446],.025)}
  box(p,'marine',-.45,.10,-.62,4.95,.17,.13)
  for(const x of w.l2?[-1.52,1.52]:[-1.52])cyl(p,'orange',x,.72,-.410,.093,.06).rotation.x=Math.PI/2
  box(prep,'teal',2.80,.62,3.26,1.40,1.10,.08)
  for(const x of [2.40,3.20]){
   const handle=ring(prep,'lake',x+.143,1.43,2.98,.070,.022)
   handle.rotation.y=.18}
  for(const x of [2.54,3.04])for(let j=0;j<4;j++)cyl(prep,'porcelain',x,.76+j*.03,2.98,.19,.024)
  counter(p,-3.05,.04,1.04,1.99,.88,'steel');basin(group(p,-3.05,.94,.10),0,0,.77,.95,.13,'steel')
  pipe(p,'steel',[[-3.4,.94,.12],[-3.4,1.39,.12],[-3.16,1.41,.12],[-3.16,1.32,.12]],.035)
  for(const x of [-1.52,1.52]){dial(x,.70,-.47);for(const d of [-1,1])box(p,'iron',x+d*.38,1.04,-.90,.10,.13,.61)}
  for(const z of [-.26,.33,.91])vessel(p,-2.89,1.05,z,.10,.20);tiles(-2.8,.9,7,'concrete');break
 case 'coffee':
  counter(p,-2.75,-1.48,.99,.86,.86,'oak');for(const x of [-2.99,-2.56]){cyl(p,'teal',x,1.12,-1.48,.16,.40);cyl(p,'glass',x,1.50,-1.48,.23,.36,.26);cyl(p,'oak',x,1.69,-1.48,.27,.05)}
  for(const x of [-1.25,1.25]){pipe(p,'steel',[[x,1.90,-.65],[x,2.18,-.69],[x,2.18,-1.76]],.047);dial(x,2.03,-1.00)}
  // Keep the pickup counter clear around the single service cup.
  box(p,'marine',0,1.40,-3.01,8.48,2.8,.22)
  for(const x of [-2.92,-1.46,0,1.46,2.92])box(p,'porcelain',x,1.37,-2.85,1.44,1.63,.12,.025)
  for(const y of [1.28,2.15]){
   for(const x of [-2.92,-1.46,1.46,2.92])bar(p,'teal',[x,y-.26,-2.77],[x,y-.05,-2.40],.04)
   box(p,'wood',0,y,-2.57,7.04,.10,.46,.022)}
  for(const x of [-2.72,-2.26,-1.80,1.63,2.10,2.57]){
   cyl(p,'porcelain',x,1.54,-2.54,.155,.39);cyl(p,'oak',x,1.75,-2.54,.165,.055)}
  for(const x of [-2.98,-2.48,2.52,3.01]){cyl(p,'teal',x,2.40,-2.57,.16,.38);cyl(p,'wood',x,2.61,-2.57,.173,.045)}
  box(p,'teal',-4.15,.73,-.90,.17,1.46,4.33);box(p,'oak',-4.15,1.50,-.90,.26,.11,4.37,.025)
  box(p,'teal',0,.40,.44,4.45,.66,.12,.02)
  for(const x of [-1.65,-.53,.53,1.65])box(p,'wood',x,.46,.52,.93,.47,.055,.02)
  break
 case 'ice':
  box(p,'teal',0,1.40,-3.02,8.47,2.80,.19)
  for(let j=0;j<12;j++)box(p,'porcelain',-3.83+j*.695,1.34,-2.89,.68,1.71,.07)
  for(const y of [1.36,2.16]){
   for(const x of [-3.08,-1.04,1.04,3.08])bar(p,'steel',[x,y-.21,-2.86],[x,y-.04,-2.45],.036)
   box(p,'wood',0,y,-2.63,7.52,.10,.47,.021)}
  for(const x of [-2.61,-2.16,1.88,2.33,2.78]){
   cyl(p,'porcelain',x,1.61,-2.59,.17,.39);cyl(p,'oak',x,1.83,-2.59,.18,.05)}
  box(p,'marine',4.11,.82,-.62,.16,1.63,4.72);box(p,'oak',4.11,1.68,-.62,.23,.10,4.79)
  awning(p,-1.83,-2.36,3.52,2.21,'lake');chute(p,[-2.96,.72,-.17],[-2.96,.69,1.59],.56)
  counter(p,-2.96,1.42,.82,.55,.58,'steel');for(const dx of [-.25,.25])box(p,'rubber',-2.96+dx,.81,1.41,.04,.11,.61)
  for(const x of [1.06,1.64])vessel(p,x,.81,-1.18,.16,.19,'card');break
 case 'lift':
  for(let j=0;j<7;j++)box(p,'concrete',-3.35,.105+j*.065,-1.53+j*.34,1.02,.20+j*.13,.37)
  for(const x of [-3.89,-2.81])bar(p,'steel',[x,.91,-1.61],[x,1.77,.54],.052)
  for(const x of [-1.52,1.52]){box(p,'marine',x,3.16,-1.51,.80,.22,.12);cyl(p,'iron',x,3.41,-1.47,.24,.40).rotation.z=Math.PI/2}
  tiles(-1.9,.71,9,'concrete');break
 case 'rail':
  counter(p,-3.05,1.29,1.43,1.23,.69);glazed(p,-3.05,1.76,1.68,1.69);awning(p,-3.05,1.46,1.74,1.91,'teal')
  for(const x of w.l2?[-1.38]:[-1.52,2.55])for(let j=0;j<5;j++)box(p,'oak',x,.12,-1.63+j*.26,1.04,.11,.23)
  for(const x of w.l2?[-2.06]:[-2.06,2.05]){footing(p,x,.32,1.52);box(p,'iron',x,1.58,.32,.22,.41,.18,.028);oval(p,'orange',x,1.62,.43,.07,.07,.025)}
  crate(prep,3.47,.02,2.85,.44);break
 case 'lock':
  if(!w.l2)walkway(p,0,-1.18,.54,3.62,'concrete')
  for(const x of [-2.8,2.81]){for(const z of [-2.21,-.42,.63]){cyl(p,'iron',x,.19,z,.10,.35);cyl(p,'brass',x,.37,z,.14,.055)}
   box(p,'oak',x,.33,-.85,.14,.16,3.50)}
  for(let j=0;j<5;j++)box(p,'milk',-2.68,.24+j*.10,-.29,.07,.026,.16);break
 case 'press':
  for(const x of w.l2?[-1.52,1.52]:[-1.52]){pipe(p,'rubber',[[x-.55,2.0,-1.27],[x-.57,2.57,-1.26],[x,2.61,-1.12],[x,2.43,-.92]],.044)
   for(const d of [-1,1]){box(p,'brass',x+d*.55,2.12,-.64,.13,.08,.12);box(p,'glass',x+d*.61,1.6,-1.09,.05,.89,.47)}}
  counter(p,0,.33,.95,.63,.65,'steel');partsTray(0,.75,.33);break
 case 'forge':
  for(const x of w.l2?[-1.52,1.52]:[-1.52]){box(p,'iron',x,1.69,-1.47,1.36,.18,.52,.04);cyl(p,'iron',x,2.17,-1.48,.17,.85);rimBand(p,x,2.43,-1.48,.19)}
  counter(p,-2.94,.88,1.15,1.06,.58,'iron');box(p,'steel',-2.93,.75,.86,.89,.20,.48,.035);box(p,'ink',-2.93,.87,.86,.48,.05,.24,.02)
  tiles(-2.8,.20,8,'clay');break
 case 'arms':
  for(const x of [-1.52,1.52]){for(const d of [-1,1])cyl(p,'brass',x+d*.43,.50,-.72,.055,.045,.055,6)
   pipe(p,'rubber',[[x,.23,-1.36],[x,.14,-1.70],[x*.51,.12,-2.03]],.055)}
  for(const x of [-.72,.72]){counter(p,x,-.47,.54,.49,.89,'steel');box(p,'rubber',x,1.01,-.47,.36,.08,.27)}
  glazed(p,-3.15,-.90,.87,1.65);partsTray(2.84,.88,2.96,prep);break
 case 'gear':
  for(const x of [-1.52,1.52]){cyl(p,'steel',x,1.32,-.9,.11,.38);box(p,'oak',x,1.03,-.27,.71,.14,.20,.02)
   for(const dx of [-.27,.27])cyl(p,'brass',x+dx,1.12,-.27,.035,.03,.035,6)}
  rack(p,-3.19,.28,.94,1.39);gear(p,-3.17,1.50,.25,.37,11);partsTray(-3.18,.27,.26);break
 case 'orchard':
  for(const z of [-2.32,-1.49,-.66,.17]){box(p,'wood',-3.77,.32,z,.08,.64,.09);box(p,'wood',3.76,.32,z,.08,.64,.09)}
  for(const x of [-3.77,3.76])bar(p,'oak',[x,.51,-2.46],[x,.51,.34],.039)
  crate(p,-2.91,.04,1.19,.54);crate(p,-3.39,.04,1.16,.39);break
 case 'shade':
  for(const x of [-2.67,0,2.67]){bar(p,'teal',[x,2.65,-2.11],[x,3.16,-1.12],.053);bar(p,'teal',[x,3.16,-1.12],[x,2.24,.24],.053)}
  bar(p,'steel',[-2.8,3.16,-1.12],[2.8,3.16,-1.12],.045)
  for(let j=0;j<5;j++)box(p,'oak',-.30,.10,-2.23+j*.55,.49,.09,.43)
  break
 case 'spray':
  pipe(p,'teal',[[-3.34,.15,-1.84],[-1.52,.15,-1.84],[-1.52,.15,-.94]],.059)
  for(const x of [-1.52,1.52]){wheel(p,x,.48,-.80,.13);for(let j=0;j<6;j++)box(p,'iron',x-.64+j*.23,.042,.36,.11,.035,.22)}
  break
 case 'swing':
  for(const x of w.l2?[-1.52,1.52]:[-1.52]){for(const z of [-1.77,-.05]){bar(p,'steel',[x-.39,.05,z],[x,1.92,z],.064);bar(p,'steel',[x+.39,.05,z],[x,1.92,z],.064)}
   cyl(p,'brass',x,2.66,-.05,.19,.20).rotation.x=Math.PI/2}
  tiles(-2.6,.36,10,'oak');break
 case 'pinball':
  for(const x of [-3.05,2.72]){footing(p,x,-2.05,1.78);oval(p,'lit',x,1.89,-2.05,.11,.13,.11)}
  box(p,'clay',-.14,1.90,-2.04,5.93,.18,.16);for(const x of [-2.1,-1.2,-.3,.6,1.5])cyl(p,'brass',x,1.92,-1.93,.068,.043).rotation.x=Math.PI/2
  break
 case 'coaster':
  for(const [x,h,z] of [[-2.5,1.61,-1.10],[-.76,.91,-.96],[1.60,.60,-.65]]){
   for(const s of [-1,1])bar(p,'steel',[x+s*.41,.08,z-.20],[x-s*.25,h-.07,z-.20],.036)}
  rail(p,-1.83,-2.17,2.69,1.10);break
 case 'bath':
  for(const x of w.l2?[-1.52,1.52]:[-1.52]){for(let j=0;j<5;j++)box(p,'teal',x-.68+j*.33,.09,.10,.30,.06,.21)
   bar(p,'steel',[x-.34,1.29,-2.45],[x+.34,1.29,-2.45],.035);box(p,'linen',x,.98,-2.43,.39,.65,.055)}
  tiles(-2.91,.79,11,'porcelain');break
 case 'laundry':
  rail(p,-1.62,-2.42,3.85,1.10);for(let j=0;j<4;j++)pot(p,-3.54,.03,-1.90+j*.49,.48)
  for(const x of [-2.48,-.58,.58,2.48])box(p,'brass',x,2.42,-.78,.18,.13,.18)
  break
 case 'feeder':
  for(const x of w.l2?[-1.52,1.52]:[-1.52]){cyl(p,'brass',x,1.14,-.90,.36,.07);rimBand(p,x,1.93,-.90,.44);if(!enabled(w.site))vessel(p,x,.04,.20,.30,.18,'porcelain')}
  rack(p,-3.06,.17,1.16,1.24);for(const x of [-3.31,-2.86])cyl(p,'wood',x,1.49,.15,.17,.41);break
 case 'smoke':
  for(const x of [-1.52,1.52]){box(p,'steel',x,1.93,-2.34,1.09,.38,.20,.035);for(let j=0;j<6;j++)box(p,'iron',x-.41+j*.16,1.94,-2.21,.065,.24,.029)}
  break
 case 'garage':
  for(const x of [-1.52,1.52])for(let j=0;j<6;j++){box(p,'milk',x,.069,-1.99+j*.49,.07,.03,.23);box(p,'brass',x+.58,.065,-1.95+j*.43,.09,.04,.15)}
  pipe(p,'iron',[[-3.58,.14,-2.39],[-3.58,1.91,-2.39],[-.82,1.91,-2.39]],.071);break
 case 'collapse':
  for(const x of [-1.52,1.52]){for(let j=0;j<5;j++)box(p,'oak',x+.55,.21,-2.12+j*.59,.33,.34,.19);box(p,'wood',x+.55,.45,-.98,.17,.12,2.70)}
  break
 case 'power':
  for(const x of [-1.52,1.52]){box(p,'iron',x,1.53,-1.53,1.12,1.30,.11);for(let j=0;j<8;j++)box(p,'steel',x,1.02+j*.14,-1.44,1.07,.065,.05)
   cyl(p,'brass',x,2.63,-1.08,.19,.49).rotation.z=Math.PI/2}
  tiles(-2.91,.66,11,'iron');break
 case 'pendulum':
  for(const x of [-.72,.72]){cyl(p,'brass',x,2.71,-1.07,.17,.22).rotation.x=Math.PI/2;box(p,'steel',x,.74,-.29,.33,.12,.30,.025)}
  for(let j=0;j<20;j++)box(p,'porcelain',-1.64+j*.17,.79,-.20,.018,.028,j%5?.08:.14);break
 case 'fluid':
  for(const x of w.l2?[-1.52,1.52]:[-1.52]){if(!enabled(w.site))vessel(p,x,.77,-.47,.23,.25,'glass');bar(p,'steel',[x,.80,-1.08],[x,1.21,-1.08],.032)}
  for(const dx of [-.34,.34])bar(p,'iron',[dx,.82,-1.56],[dx,2.66,-1.56],.044);break
 case 'queue':
  for(const x of [-1.52,1.52]){for(const z of [-1.8,-1.15]){footing(p,x-.73,z,1.60);footing(p,x+.73,z,1.60)}
   box(p,'teal',x,1.67,-1.47,1.57,.11,.76);box(p,'wood',x,1.21,-1.82,1.52,.87,.09)}
  crate(p,-3.05,.04,.51,.64);crate(p,-3.05,.60,.51,.51);break
 }
}
function rimBand(p,x,y,z,r){const band=ring(p,'brass',x,y,z,r,.026);band.rotation.x=Math.PI/2}
