import {box,cyl,bar,ring} from '../../assets/kit'

// The service opening is on the left edge of the low pass. Its awning runs
// across the opening, outside the island-to-plate sight lines.
export function counterStall(p){
 const panel=(...args)=>box(p,...args)
 // Quarry tile cooking bay, oak customer-side apron and flush steel threshold.
 panel('#bb9476',0,-.028,.24,9.05,.061,6.84)
 for(let x=-4;x<=4;x++)panel('linen',x,.003,.24,.014,.005,6.84)
 for(let j=0;j<9;j++)panel('linen',0,.003,-3.13+j*.84,9.05,.005,.014)
 panel('brass',0,-.002,3.64,9.05,.005,.046)
 // Far wall: the preparation sink and draining board share a tiled plinth.
 panel('teal',0,.16,-3.76,10.7,.32,.11)
 panel('lake',0,1.09,-3.71,10.55,.085,.11)
 for(let i=0;i<23;i++)for(let j=0;j<3;j++){
  panel(j===2?'linen':'porcelain',-5.15+.45*i,.48+j*.225,-3.72,.438,.214,.07)
 }
 panel('teal',1.44,.54,-2.99,4.55,.99,1.00,.04)
 panel('steel',1.44,1.06,-2.99,4.72,.10,1.08,.035)
 for(const x of [-.15,1.25,2.69]){
  panel('lake',x,.57,-2.475,1.26,.79,.044,.025)
  bar(p,'brass',[x-.16,.86,-2.42],[x+.16,.86,-2.42],.023)
 }
 panel('iron',.48,1.121,-2.98,1.20,.034,.68,.065)
 panel('lake',.48,1.141,-2.98,1.01,.018,.48,.045)
 bar(p,'steel',[.48,1.12,-3.38],[.48,1.65,-3.38],.036)
 bar(p,'steel',[.48,1.65,-3.38],[.48,1.65,-3.03],.036)
 for(let j=0;j<8;j++)panel('steel',1.34+j*.14,1.124,-2.98,.045,.036,.76)
 // A split capture hood hung at the back edge of the double range. Two
 // tapered heads feed one horizontal flue and one wall thimble.
 for(const x of [-1.21,1.21]){
  const hood=cyl(p,'clay',x,2.50,-.65,.58,.28,.32,4);hood.rotation.y=Math.PI/4
  const hem=cyl(p,'brass',x,2.35,-.65,.60,.045,.60,4);hem.rotation.y=Math.PI/4
  panel('iron',x,2.32,-.65,.66,.035,.56)
  for(let j=0;j<6;j++)panel('steel',x-.25+j*.10,2.30,-.65,.037,.025,.43)
  bar(p,'steel',[x,2.83,-.72],[x,3.12,-3.71],.045)
  panel('brass',x,3.12,-3.70,.20,.14,.07)
  cyl(p,'iron',x,2.77,-.65,.15,.34,.15,12)
  bar(p,'steel',[x,2.92,-.65],[x,2.92,-1.42],.16)
 }
 bar(p,'teal',[-1.39,2.92,-1.42],[1.39,2.92,-1.42],.19)
 bar(p,'teal',[0,2.92,-1.42],[0,2.92,-3.73],.19)
 panel('iron',0,2.92,-3.70,.58,.59,.11)
 for(const z of [-1.72,-3.13]){panel('brass',0,2.92,z,.405,.413,.063)}
 // Nested service bowls and the drying rail belong to the sink side.
 for(const x of [2.72,3.15]){
  for(let j=0;j<4;j++){cyl(p,'porcelain',x,1.15+j*.047,-3.02,.14,.08,.22,18)
   ring(p,'teal',x,1.19+j*.047,-3.02,.21,.013).rotation.x=Math.PI/2}
 }
 bar(p,'steel',[1.38,.86,-2.37],[2.36,.86,-2.37],.021)
 for(const x of [1.4,2.34])bar(p,'steel',[x,.86,-2.49],[x,.86,-2.37],.025)
 panel('linen',1.88,.65,-2.37,.40,.43,.044)
 for(const x of [1.76,1.81])panel('teal',x,.66,-2.344,.017,.40,.011)
 // Service hatch, viewed edge-on from the cooking end. Guests stand outside.
 const sx=-3.69,cz=1.94
 for(const z of [.47,3.41]){
  panel('teal',sx,.12,z,.45,.22,.40,.03)
  panel('wood',sx,1.49,z,.18,2.91,.18)
  for(const y of [.29,2.51])panel('brass',sx,y,z,.20,.075,.21)
  bar(p,'oak',[sx,2.25,z],[sx-.64,2.72,z],.057)
 }
 panel('oak',sx,2.77,cz,.25,.23,3.14)
 panel('teal',sx,.54,cz,.21,1.03,3.1)
 for(let j=0;j<14;j++)panel('lake',sx+.121,.55,.59+j*.205,.034,.89,.025)
 panel('oak',sx,1.075,cz,.76,.14,3.22,.04)
 panel('brass',sx+.385,1.055,cz,.024,.067,3.23)
 // Striped folded sheet awning, set just outside the operator's aisle.
 for(let j=0;j<9;j++){
  const z=.58+j*.338,m=j%2?'porcelain':'clay'
  const leaf=panel(m,sx-.48,2.80,z,1.16,.08,.338);leaf.rotation.z=.18
  panel(m,sx-1.03,2.60,z,.07,.23,.338)
 }
 // Connect the hatch sill to the left dispatch plate; a bracket carries its lip.
 panel('oak',-2.86,1.095,2.80,.99,.15,.90,.03)
 bar(p,'iron',[-3.52,.69,2.8],[-2.96,1.04,2.8],.048)
 // The two pick-up wings share a ledge on the customer side. Its open
 // centre underneath leaves the original robot approach and wheels clear.
 panel('oak',0,1.08,3.64,4.96,.12,.36,.035)
 panel('teal',0,.96,3.79,4.88,.16,.08)
 for(const x of [-2.32,2.32]){panel('wood',x,.51,3.66,.13,1.03,.14)
  bar(p,'iron',[x,.66,3.64],[x*.85,1.02,3.64],.033)}
 // Customer facade: two open pick-up lights on one masonry sill.
 // Only the lateral end returns and mullions rise above the counter.
 for(const x of [-3.48,0,3.48]){
  panel('wood',x,1.09,4.02,.14,2.18,.14)
  panel('brass',x,1.98,4.02,.155,.07,.155)
 }
 panel('teal',0,2.18,4.02,7.10,.18,.22)
 for(const x of [-1.74,1.74]){
  panel('clay',x,.48,4.02,3.32,.96,.14)
  panel('oak',x,.99,4.02,3.32,.094,.29)
  for(let j=0;j<8;j++)panel('wood',x-1.52+j*.43,.46,4.11,.035,.82,.04)
 }
 // Hot line: continuous enamel cabinet, folded steel rim, inset knobs and feet.
 panel('teal',0,.55,.09,3.92,.91,.99,.048)
 panel('rubber',0,.11,.09,3.63,.15,.78)
 panel('steel',0,1.075,.09,4.12,.13,1.03,.036)
 for(const x of [-.97,.97]){
  panel('lake',x,.56,.605,1.75,.68,.045,.028)
  panel('steel',x,.92,.619,1.77,.095,.065)
  for(const dx of [-.45,.45]){const knob=cyl(p,'rubber',x+dx,.78,.655,.089,.079,.089,12);knob.rotation.x=Math.PI/2}
  for(let j=0;j<7;j++)panel('marine',x-.49+j*.162,.42,.636,.092,.036,.023)
 }
 // Fixed slide edges, fasteners and stops help read scale in the close view.
 for(const x of [-2.04,2.04]){
  for(const z of [1.45,2.80]){
   panel('iron',x,1.015,z+.51,1.22,.16,.062)
   for(const dx of [-.49,.49]){
    const bolt=cyl(p,'brass',x+dx,1.034,z+.547,.028,.021,.028,8);bolt.rotation.x=Math.PI/2
    panel('steel',x+dx,.12,z-.30,.18,.10,.18)
   }
  }
  for(const dx of [-.42,.42])panel('rubber',x+dx,1.218,3.17,.11,.075,.12)
 }
}
