import {enabled} from '../../style-review/range'
// Family-specific edge conditions and access structures of the scale models.
import {group,box,cyl,bar,oval,footing,rail,counter,walkway,rack,crate,screen,wheel} from './fittings'
export function architecture(p,w){
 switch(w.family){
 case 'milk':{
  // A cutaway breakfast counter with the service hatch on its street side.
  box(p,'marine',0,1.43,-3.03,8.48,2.86,.19)
  box(p,'oak',0,2.88,-3.02,8.52,.11,.25)
  for(let j=0;j<13;j++)for(let row=0;row<3;row++)
   box(p,'porcelain',-3.89+j*.645,.48+row*.29,-2.88,.63,.278,.06,.012)
  box(p,'oak',0,1.19,-2.69,7.96,.12,.47,.026)
  // Open return wall frames the cup store, leaving a clear sightline from the aisle.
  box(p,'teal',4.13,.66,.18,.16,1.32,6.48)
  box(p,'oak',4.13,1.36,.18,.25,.11,6.54,.02)
  for(const z of [-2.78,-.79,1.20,3.19]){
   box(p,'teal',4.13,1.99,z,.16,1.43,.14)
   box(p,'steel',4.02,1.37,z,.052,.23,.20)}
  box(p,'wood',4.13,2.73,.18,.25,.14,6.38,.024)
  for(const x of [-2.80,-.93,.94,2.81]){
   box(p,'wood',x,2.06,-2.87,1.76,.92,.20,.03)
   for(const dx of [-.43,.43]){
    box(p,'teal',x+dx,2.07,-2.74,.82,.81,.08,.024)
    bar(p,'steel',[x+dx-.12,1.79,-2.67],[x+dx+.12,1.79,-2.67],.021)}}
  for(const x of [-2.4,-1.92,1.54,2.02,2.50]){
   cyl(p,'porcelain',x,1.42,-2.72,.146,.33);cyl(p,'wood',x,1.61,-2.72,.153,.048)}
  break}
 case 'lift':
  for(let j=0;j<4;j++)for(const x of [-3.89,-2.81])bar(p,'steel',[x,.22+j*.25,-1.60+j*.65],[x,.99+j*.25,-1.60+j*.65],.035)
  box(p,'teal',0,1.99,-3.01,8.55,3.98,.15)
  for(const x of [-3.53,-2.66,0,2.66,3.53]){
   box(p,'porcelain',x,1.78,-2.88,.80,3.47,.15);box(p,'oak',x,1.03,-2.75,.79,.15,.14)}
  for(const x of [-1.52,1.52])for(let j=0;j<3;j++){
   box(p,'marine',x,.70+j*1.35,-2.80,1.78,1.16,.12)
   box(p,'steel',x,.16+j*1.35,-2.64,1.88,.11,.27)}
  box(p,'oak',0,4.01,-3.01,8.60,.12,.31)
  box(p,'teal',4.10,.71,-.65,.18,1.42,4.7)
  box(p,'wood',4.10,1.47,-.65,.25,.11,4.74)
  for(const z of [-.45,.84]){box(p,'teal',3.59,.27,z,.57,.54,.12)}
  box(p,'oak',3.58,.57,.20,.66,.12,1.73,.032)
  break
 case 'lock':{
  // A continuous upper reach feeds the two gate mouths. Towpaths sit above the waterline.
  // The lower reach runs across the foreground and exits beside the lock house.
  box(p,'concrete',-.73,.015,1.17,6.83,.15,.99)
  box(p,'water',-.73,w.l2?.58:.14,1.17,6.70,.10,.93)
  box(p,'concrete',-.73,.20,1.70,6.88,.39,.16)
  for(const x of [-2.78,2.78]){
   box(p,'oak',x,.32,1.10,.55,.15,1.57)
   for(let j=0;j<7;j++)box(p,'wood',x,.408,.45+j*.21,.56,.045,.19)}
  box(p,'concrete',0,-.05,-3.85,6.39,.39,2.77)
  box(p,'water',0,.58,-3.76,5.93,.11,2.66)
  for(const x of [-3.08,3.08]){
   box(p,'concrete',x,.41,-3.78,.35,.94,2.79)
   box(p,'oak',x,.93,-3.78,.39,.12,2.82)}
  for(const x of [-2.76,2.76]){
   for(const z of [-3.55,-2.67]){cyl(p,'iron',x,.88,z,.12,.33);cyl(p,'brass',x,1.07,z,.16,.06)}}
  if(!w.l2){
  box(p,'concrete',0,.34,-2.19,.63,.94,2.35)
  for(const z of [-2.99,-2.53,-2.07,-1.61])box(p,'wood',0,.85,z,.64,.11,.44)
  for(const z of [-2.34,-.81]){footing(p,0,z,1.40);wheel(p,0,1.46,z,.24)}
  }
  // Gatekeeper's workshop on the dry outer bank.
  box(p,'teal',-3.69,.67,-1.00,1.0,1.34,1.54,.045)
  box(p,'porcelain',-3.69,1.01,-.21,.83,.46,.07)
  for(const x of [-3.91,-3.47])box(p,'lake',x,1.03,-.16,.37,.32,.045)
  box(p,'wood',-3.69,1.43,-1.0,1.23,.16,1.84,.035)
  for(const s of [-1,1]){box(p,'oak',s*3.02,.085,-.81,.49,.15,3.47);for(let j=0;j<10;j++)box(p,'wood',s*3.02,.17,-2.36+j*.34,.49,.035,.32)
   for(const z of [-2.3,.69])bar(p,'linen',[s*2.8,.36,z],[s*3.06,.16,z+.18],.024)}
  break}
 case 'orchard':
  for(const x of [-1.52,1.52])for(const z of [-1.50,-.80]){bar(p,'leaf',[x+.07,1.31,z],[x+.43,1.63,z+.14],.032);oval(p,'sage',x+.38,1.56,z+.09,.20,.075,.13)}
  for(let j=0;j<7;j++)box(p,'concrete',-.40+.17*Math.sin(j),.025,-2.46+j*.55,.41,.047,.37,.045)
  break
 case 'pinball':{
  // Open-backed decorated ball hood. Shafts under the sloped deck are visible in section.
  for(const x of [-1.81,.43]){for(const z of [-2.03,-.23])footing(p,x,z,1.44-(x+1.81)*.14)
   for(const z of [-2.05,-.19])bar(p,'brass',[x-.30,.15,z],[x+.29,1.13,z],.052)}
  for(const x of [-.77,-.12]){const rib=[];for(let k=0;k<=8;k++){
    const a=Math.PI*k/8;rib.push([x,1.11+.69*Math.sin(a),-1.12+.83*Math.cos(a)])}
   for(let k=1;k<rib.length;k++)bar(p,'clay',rib[k-1],rib[k],.064)}
  for(const z of [-1.76,-1.12,-.48]){const y=1.13+.69*Math.sqrt(Math.max(0,1-((z+1.12)/.83)**2));bar(p,'brass',[-.77,y,z],[-.12,y,z],.032)}
  for(const x of [-2.1,-1.45,.40]){const z=x<0?-1.99:-.27;box(p,'rubber',x,1.35-.13*x,z,.51,.17,.11,.044)}
  break}
 case 'laundry':
  box(p,'clay',0,.10,-1.34,6.14,.17,2.39);for(let j=0;j<11;j++)box(p,'porcelain',-2.86+j*.57,.196,-1.34,.55,.027,2.33)
  for(const x of [-3.18,2.73])footing(p,x,-2.37,2.64)
  bar(p,'oak',[-3.24,2.64,-2.37],[2.83,2.64,-2.37],.11)
  for(const x of [-2.65,-1.63,-.61]){const tile=box(p,'clay',x,2.58,-2.06,1.0,.085,.75);tile.rotation.x=.17}
  break
 case 'smoke':
  for(const x of [-2.31,.75]){
   box(p,'concrete',x,1.0,-1.92,.13,2.0,1.16);box(p,'teal',x,1.96,-1.89,.22,.15,1.35)
   for(const z of [-2.32,-1.48]){box(p,'steel',x+.09,1.36,z,.065,.42,.09);bar(p,'brass',[x+.12,.90,z],[x+.12,1.20,z],.023)}}
  for(const s of [-1,1]){box(p,'steel',s*.83,1.90,-2.41,1.12,.22,.35);box(p,'teal',s*.83,1.93,-2.23,.83,.10,.035)}
  break
 case 'garage':
  for(const x of [-2.5,2.5]){box(p,'concrete',x,.36,-.95,.16,.73,3.17);for(const z of [-1.96,-.98,.0])box(p,'brass',x,.76,z,.18,.04,.47)}
  for(const x of [-1.52,1.52]){for(let j=0;j<10;j++)box(p,'steel',x-.49+j*.108,.074,.55,.058,.04,.22)
   enabled(w.site)?bar(p,'steel',[x+.69,.88,-2.68],[x+.69,.49,-1.36],.045):bar(p,'steel',[x-.67,.91,-2.68],[x+.65,.91,-2.68],.045)}
  break
 case 'collapse':
  for(const x of [-1.52,1.52]){for(const z of [-1.45,-.49,.47]){
   box(p,'clay',x+.56,.49,z,.33,.15,.28,.018);box(p,'oak',x+.56,.68,z,.20,.27,.22,.015)}
   box(p,'wood',x+.56,.85,-.53,.23,.12,2.35,.02)}
  break
 case 'power':
  // Section through the elevated unloading floor and the battery switch room.
  box(p,'concrete',0,1.85,-2.20,7.1,.23,1.26)
  for(const x of [-3.36,0,3.36]){footing(p,x,-2.22,1.77);box(p,'steel',x,1.68,-2.20,.52,.13,1.13)}
  for(const x of [-2.78,0,2.78])rail(group(p,x,1.99,-2.58),0,0,1.25,.60)
  for(const x of [-1.52,1.52]){
   for(const side of [-1,1])bar(p,'steel',[x+side*.48,.37,-1.18],[x+side*.48,2.42,-1.18],.034)
   box(p,'oak',x,.42,-1.39,1.10,.14,.14)}
  rack(p,-3.25,.17,1.11,1.33);crate(p,-3.28,.23,.19,.45);crate(p,-3.24,1.40,.17,.34)
  break
 case 'pendulum':
  // Separate vibration-isolated plinth and braced uprights carry both pivots.
  box(p,'concrete',0,.12,-1.04,5.3,.23,1.64,.07)
  for(const x of [-2.31,2.31]){
   box(p,'iron',x,.29,-1.04,.56,.13,1.25,.035)
   for(const z of [-1.52,-.55])bar(p,'steel',[x,.33,z],[x,2.35,-1.07],.065)}
  screen(p,-3.08,-.25,.82,1.36,'marine')
  for(const x of [-.72,.72]){box(p,'brass',x,2.54,-1.03,.27,.20,.27,.03)
   for(const d of [-1,1])cyl(p,'iron',x+d*.10,2.66,-.97,.029,.037,.029,6)}
  break
 case 'coaster':
  // Cutaway grade enclosure with a service door, glazing bars and inspection roof.
  for(const x of [-1.27,.53]){footing(p,x,-1.93,1.72);bar(p,'steel',[x,1.65,-1.92],[x,1.36,-.83],.048)}
  box(p,'marine',-.37,.78,-1.99,1.98,1.54,.13)
  box(p,'oak',-.38,1.72,-1.71,2.13,.11,.62,.025)
  for(const x of [-.87,.10]){box(p,'lake',x,1.06,-1.902,.78,.69,.043,.024);bar(p,'steel',[x-.36,1.06,-1.87],[x+.36,1.06,-1.87],.023)}
  for(const x of [-2.90,-2.36]){bar(p,'brass',[x,.29,-1.24],[x,1.57,-1.22],.035);box(p,'steel',x,.14,-1.19,.33,.25,.39,.03)}
  break
 case 'fluid':
  // Elevated reservoir, clamped descending manifold and sink return beneath the outlets.
  box(p,'porcelain',0,1.02,-2.27,4.57,.43,.13)
  for(let j=0;j<10;j++)box(p,'sage',-2.07+j*.46,1.04,-2.19,.44,.33,.03)
  for(const x of [-.44,.44]){bar(p,'brass',[x,.81,-1.55],[x,2.64,-1.55],.039);box(p,'iron',x,.84,-1.55,.24,.09,.24)}
  cyl(p,'steel',0,2.59,-1.56,.46,.09);cyl(p,'brass',0,2.67,-1.56,.16,.12)
  for(const x of w.l2?[-1.52,1.52]:[-1.52]){
   bar(p,'teal',[x,.40,-.57],[x,.40,-2.11],.065);bar(p,'teal',[x,.40,-.57],[x,.76,-.57],.065)
   box(p,'steel',x,.78,-.43,.79,.10,.65,.04)
   for(let j=0;j<5;j++)box(p,'ink',x+.26,.837,-.63+j*.088,.14,.012,.024)}
  break
 case 'queue':
  // Serpentine infeed returns and parcel stops behind the two visible roller beds.
  for(const x of [-1.52,1.52]){
   const side=Math.sign(x),y=x<0?.79:1.15,xx=x+side*.93
   counter(p,xx,-1.52,.55,2.19,y-.14,'iron')
   for(let j=0;j<11;j++)cyl(p,'steel',xx,y,-2.49+j*.189,.062,.47).rotation.z=Math.PI/2
   box(p,'teal',xx+side*.27,y+.07,-1.51,.06,.18,2.21)
   box(p,'teal',(x+xx)/2,y-.04,-2.52,1.43,.12,.48,.04)
   crate(p,xx,y+.06,-1.31,.30);crate(p,xx,y+.06,-1.86,.31)}
  box(p,'marine',.39,1.17,1.15,.17,.24,.18,.025);oval(p,'lake',.29,1.17,1.15,.021,.049,.049)
  break
 }
}
