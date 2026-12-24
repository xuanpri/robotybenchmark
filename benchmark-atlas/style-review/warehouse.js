import {refit,revised,framing} from './layout/refit'
import {fitted} from './palette/places'
import {decorate,enabled} from './range'
import {studio as existing} from '../batches/places-v6/scene'
import {box,cyl,bar,crate,group,oval} from '../assets/kit'

function receivingBay(p){
 // A masonry side return joins the clerestory. The forklift crossing stays open.
 box(p,'teal',-5.28,.63,-.10,.18,1.26,7.4)
 box(p,'wood',-5.28,1.30,-.10,.24,.10,7.46)
 for(const x of [-4.35,-2.65,-.95,.75,2.45,4.15]){
  box(p,'porcelain',x,1.46,-3.98,1.68,2.89,.12)
  box(p,'marine',x-.82,1.53,-3.88,.10,3.05,.18)
  box(p,'teal',x,.46,-3.88,1.60,.83,.10)}
 box(p,'oak',0,2.99,-3.93,10.25,.11,.22)
 // Driver check-in hatch beside the pallet stacks.
 box(p,'marine',-5.12,1.51,2.55,.14,1.24,1.88)
 box(p,'lake',-5.03,1.63,2.55,.07,.64,1.52)
 box(p,'oak',-4.95,1.20,2.55,.51,.10,1.99)
 for(const z of [1.81,3.26])bar(p,'steel',[-5.10,.84,z],[-4.78,1.16,z],.035)
 for(const x of [3.97,4.52]){box(p,'wood',x,.10,2.75,.15,.17,1.3)}
 for(let j=0;j<5;j++)box(p,'oak',4.25,.22,2.20+j*.25,1.09,.09,.21)
 crate(p,4.25,.28,2.70,.73)
}
function rackService(p){
 // A closed maintenance spine follows the back of the mobile shelving.
 box(p,'teal',0,1.62,-3.61,10.38,3.24,.14)
 for(let j=0;j<8;j++){
  const x=-4.54+j*1.30
  box(p,'porcelain',x,2.28,-3.51,1.27,1.58,.08)
  box(p,'oak',x,3.26,-3.59,1.30,.10,.24)}
 box(p,'teal',5.12,1.18,-.78,.16,2.36,5.54)
 for(const z of [-2.84,-1.52,-.20,1.12]){
  box(p,'porcelain',5.01,1.36,z,.08,1.77,1.27)
  box(p,'wood',4.94,.46,z,.10,.10,1.26)}
 // The rail motor, cable conduit and grease-service door belong to the end bay.
 box(p,'marine',4.75,.56,.98,.58,1.08,1.09,.045)
 box(p,'lake',4.42,.71,.98,.075,.50,.81,.018)
 for(let j=0;j<5;j++)box(p,'iron',4.36,.58+j*.068,.96,.04,.023,.51)
 bar(p,'steel',[4.78,.18,.56],[4.78,.18,-1.84],.057)
 for(const z of [-1.84,-.20])bar(p,'rubber',[4.78,.18,z],[4.04,.18,z],.055)
 for(const z of [2.32,2.91])box(p,'teal',4.66,.36,z,.11,.72,.14)
 box(p,'wood',4.63,.77,2.62,.84,.12,1.03,.028)
 for(const z of [2.45,2.78])cyl(p,'steel',4.63,.93,z,.12,.21)
}
function loadingFloor(p){
 // Two service openings in the same cream masonry facade, with recessed plant room.
 box(p,'teal',0,1.60,-3.52,9.81,3.20,.14)
 for(const x of [-4.12,-2.71,0,2.71,4.12]){
  box(p,'porcelain',x,1.54,-3.37,x===0?.75:1.31,2.94,.17)
  box(p,'teal',x,.35,-3.25,x===0?.75:1.31,.64,.12)}
 box(p,'wood',0,3.25,-3.48,9.96,.16,.32)
 for(const x of [-1.30,1.30]){
  box(p,'teal',x,2.86,-3.11,2.18,.28,.21)
  box(p,'lake',x,2.86,-2.99,.36,.10,.04)}
 box(p,'porcelain',-4.88,1.30,-.75,.18,2.60,5.30)
 box(p,'marine',-4.76,.42,-.75,.12,.82,5.28)
 box(p,'oak',-4.78,2.64,-.75,.32,.11,5.34)
 box(p,'teal',-4.60,.97,-1.58,.28,1.38,1.22,.035)
 for(let j=0;j<7;j++)box(p,'iron',-4.44,.68+j*.085,-1.58,.035,.029,.77)
 for(const z of [-.70,-.22])bar(p,'steel',[-4.63,.17,z],[-4.63,2.32,z],.053)
 for(const x of [3.66,4.28])box(p,'marine',x,.15,2.12,.13,.30,.97)
 box(p,'wood',3.97,.35,2.12,1.09,.13,1.06,.023)
 crate(p,3.97,.43,2.12,.69)
}
function dispatchHall(p){
 // Collection side of the Y junction. The receiving shutters face the short spur.
 box(p,'teal',0,1.30,3.73,10.48,2.60,.16)
 for(let j=0;j<6;j++){
  const x=-4.36+j*1.74
  box(p,'porcelain',x,1.55,3.61,1.69,1.73,.08)
  box(p,'wood',x,2.64,3.71,1.75,.12,.26)}
 for(const x of [1.71,3.32]){
  box(p,'marine',x,1.15,3.48,1.51,2.23,.17)
  for(let j=0;j<9;j++)box(p,'steel',x,.20+j*.225,3.37,1.32,.20,.06)
  box(p,'lake',x,2.31,3.37,.43,.10,.08)}
 box(p,'teal',-5.19,.70,1.25,.17,1.40,4.98);box(p,'oak',-5.19,1.44,1.25,.27,.10,5.05)
 // Packed consignments stand on a low staging pallet, beyond the merge.
 for(const x of [-3.6,-2.70])box(p,'iron',x,.11,2.58,.16,.21,1.06)
 for(let j=0;j<5;j++)box(p,'wood',-3.15,.23,2.11+j*.23,1.50,.11,.20)
 crate(p,-3.47,.30,2.56,.66);crate(p,-2.81,.30,2.52,.54)
}
function shuttleStop(p,cars){
 // The dispatch lever faces away from the rails, on the aisle side of the gate.
 box(p,'marine',.40,.45,1.94,.32,.90,.32,.03)
 box(p,'porcelain',.40,.94,1.94,.48,.10,.39,.025)
 bar(p,'steel',[.40,1.01,1.94],[.46,1.20,1.94],.029)
 oval(p,'orange',.46,1.22,1.94,.061,.051,.06)
 for(const [i,g] of cars.entries()){
  g.clear()
  box(g,'teal',0,.13,0,2.22,.24,1.31,.085)
  box(g,'porcelain',0,.258,0,2.11,.04,1.23)
  for(const x of [-.73,.73])for(const z of [-.52,.52]){
   cyl(g,'rubber',x,.13,z,.165,.16).rotation.x=Math.PI/2
   cyl(g,'steel',x,.13,z*1.12,.086,.064).rotation.x=Math.PI/2}
  for(const x of [-.95,.93]){
   box(g,'teal',x,.54,0,.12,.56,1.19,.035)
   for(const z of [-.55,.55])bar(g,'teal',[x,.70,z],[x*.85,1.63,z],.045)
   box(g,'glass',x*.92,1.17,0,.047,.69,1.03)
   for(const z of [-.40,.40])oval(g,x>0?'lit':'orange',x*1.083,.56,z,.038,.074,.077)}
  box(g,'porcelain',0,1.66,-.34,2.03,.105,.60,.036)
  box(g,'teal',0,1.59,-.59,2.04,.11,.095)
  box(g,'wood',-.68,.53,0,.36,.095,.91,.027)
  box(g,'wood',-.86,.70,0,.09,.38,.91,.025)
  for(const x of [-.56,.56])bar(g,i?'lake':'orange',[x,.28,.55],[x,.91,.55],.038)
  box(g,'steel',0,.252,.66,.92,.068,.14)
 }
}
function salvageQuay(p,crates){
 // Bridge crane runways on the open downstream side of the bridge.
 for(const z of [-2.65,2.33]){
  for(const x of [1.11,4.57]){
   box(p,'concrete',x,.04,z,.35,.23,.36);box(p,'teal',x,1.58,z,.14,3.03,.14)}
  box(p,'steel',2.84,3.12,z,3.66,.12,.14)}
 box(p,'wood',3.96,.105,2.05,1.03,.17,.94)
 for(const side of [-1,1]){box(p,'teal',3.96+side*.49,.31,2.05,.07,.36,.94)
  box(p,'teal',3.96,.31,2.05+side*.44,1.03,.36,.07)}
 for(const g of crates){box(g,'steel',0,.59,0,.34,.047,.17,.018)
  bar(g,'iron',[-.09,.61,0],[.09,.61,0],.025)}
}
function ferryBerths(p,boats){
 for(const [i,g] of boats.entries()){
  g.clear()
  oval(g,i?'teal':'marine',0,.02,0,1.02,.30,1.45)
  bar(g,'steel',[-.79,1.54,-1.01],[-.79,2.32,-1.01],.027)
  box(g,i?'lake':'orange',-.59,2.16,-1.01,.41,.241,.038)
  box(g,'oak',0,.24,0,1.93,.14,2.55,.07)
  for(let j=0;j<12;j++)box(g,'wood',0,.318,-1.16+j*.211,1.85,.018,.202)
  // The pilot's seat stays aft. The flat midships deck is the robot landing.
  box(g,'teal',0,.63,-1.01,1.54,.58,.38,.045)
  box(g,'porcelain',.43,.97,-.99,.56,.08,.40,.022)
  for(const x of [-.76,.76])bar(g,'teal',[x,.91,-1.12],[x,1.49,-.99],.036)
  box(g,'glass',0,1.23,-1.07,1.45,.48,.05)
  box(g,'wood',0,1.54,-1.05,1.72,.09,.59,.026)
  for(const z of [-1.02,.02,1.05]){
   bar(g,'steel',[.88,.31,z],[.88,.91,z],.038)
   cyl(g,'rubber',.95,.23,z,.11,.36)}
  bar(g,'oak',[.88,.91,-1.08],[.88,.91,1.12],.046)
  for(const x of [-.85,.85])bar(g,'teal',[x,.31,1.18],[x,.88,1.18],.038)
  bar(g,'oak',[-.86,.88,1.18],[.86,.88,1.18],.046)
 }
}
function cargoBerth(p,boats){
 box(p,'teal',.76,.40,1.58,.41,.80,.36)
 box(p,'wood',.76,.84,1.58,.53,.08,.45,.022)
 bar(p,'iron',[.76,.89,1.58],[.81,1.07,1.58],.028)
 oval(p,'orange',.81,1.09,1.58,.06,.06,.06)
 const redundant=[]
 p.traverse(o=>{
  if(o.isMesh&&Math.abs(Math.abs(o.position.x)-3.2)<.001&&Math.abs(o.position.z+2.16)<.001&&Math.abs(o.position.y-2.23)<.001)redundant.push(o)})
 for(const o of redundant)o.removeFromParent()
 for(const x of [-3.20,3.20]){
  box(p,'steel',x,2.98,-1.56,.16,.16,3.46)
  bar(p,'marine',[x,1.65,.34],[x,2.9,-1.74],.075)}
 for(const [i,g] of boats.entries()){
  g.clear();g.scale.set(1,1,1)
  oval(g,i?'teal':'marine',0,.15,0,2.22,.23,.43)
  box(g,'oak',0,.30,0,4.17,.09,.80,.045)
  for(const side of [-1,1]){
   box(g,'teal',0,.40,side*.38,4.08,.14,.07)
   cyl(g,'brass',side*1.86,.49,.27,.06,.16)}
  // The cargo beds are clear amidships; the pilot stands at the stern.
  box(g,'porcelain',-1.81,.61,0,.37,.53,.53,.04)
  box(g,'lake',-1.61,.73,0,.03,.21,.40)
 }
}
const decorations={'07':receivingBay,'08':rackService,'09':loadingFloor,'10':dispatchHall,'14':shuttleStop,'17':salvageQuay,'18':ferryBerths,'20':cargoBerth}
export function studio(id,renderer){const view=id.startsWith('10-')?cam=>{
 cam.position.set(1.55,8.75,-4.32);cam.lookAt(0,.69,-.18);cam.fov=44
}:id.startsWith('14-')?cam=>{
 cam.position.set(5.7,5.4,7.8);cam.lookAt(0,.82,-.55);cam.fov=44
}:enabled(id)&&id.startsWith('35-')?cam=>{
 cam.position.set(.5,4.4,-6.1);cam.lookAt(0,.62,-.95);cam.fov=42
}:fitted(id)&&id.startsWith('30-')?cam=>{
 cam.position.set(-1.48,7.15,5.66);cam.lookAt(0,.87,-.77);cam.fov=47
}:enabled(id)&&id.startsWith('30-')?cam=>{
 cam.position.set(-1.25,8.75,4.28);cam.lookAt(0,.62,-.77);cam.fov=48
}:undefined
const n=id.slice(0,2),dress=decorations[n]||(enabled(id)?p=>decorate(p,id):undefined)
const lens=revised(id)&&framing[n]
return existing(id,renderer,lens?cam=>{cam.position.set(...lens[0]);cam.lookAt(...lens[1]);cam.fov=lens[2]}:view,
 revised(id)?(p,t)=>{dress?.(p,t);refit(p,id)}:dress,enabled(id))}
