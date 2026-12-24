import {studio as base, frame,device} from '../sets-v4/scene'
import {studio as frozen} from '../places-v5/scene'
import {dress,cartLoad,movingFittings} from '../places-v5/places'
import {curbStation,liftStation,saddleBasket,harvestTrolley,hookStand} from './station-details'
import {stations} from '../sets-v4/geography'
import {box,cyl,bar,group,mat} from '../../assets/kit'
export {frame,device}
export const revised=id=>!['07','10','18','20'].includes(id.slice(0,2))&&id!=='08-L1'
const cameras={crop:[.4,9.6,-1.8],traffic:[.6,9,3.9],walkway:[-6.8,3.9,-4],crate:[6.9,2.9,-3.2],bottle:[.5,4.4,-6.1],carousel:[.7,8.4,3.9],curtain:[-2.3,7.1,4.6]}
function panorama(cam,k){
 if(!cameras[k])return
 cam.position.set(...cameras[k]);cam.lookAt(0,.62,-.95);cam.fov=46
}
// Each receiving station is mounted at the operator's side, outside the moving lane.
const stationsWithTools={rack:'hook',lift:'brake',traffic:'brake',crop:'basket',carousel:'basket',curtain:'tray',domino:'blades',tracer:'vials'}
function workOffset(k){if(k==='carousel')return [1.02,.44];if(k==='tracer')return [-.75,.65];return k==='domino'?[-.12,1.03]:[.72,.57]}
function glassCanopy(stage){
 stage.traverse(mesh=>{if(mesh.userData.viewPart==='carousel-canopy'){
  mesh.material=mat('glass');mesh.castShadow=false
 }})
 for(let j=0;j<12;j++){
  const angle=j*Math.PI/6,dx=Math.cos(angle),dz=Math.sin(angle)
  bar(stage,'brass',[.42*dx,2.90,-1.18+.42*dz],[2.61*dx,2.49,-1.18+2.61*dz],.025)
 }
}
function workSurface(stage,k){
 const type=stationsWithTools[k];if(!type)return
 const [x,z]=stations[k][1],[dx,dz]=workOffset(k)
 if(k==='carousel')return saddleBasket(stage)
 if(k==='crop')return harvestTrolley(stage,x+dx,z+dz)
 if(k==='rack')return hookStand(stage,x+dx,z+dz)
 if(k==='lift')return liftStation(stage,x+dx,z+dz)
 if(k==='traffic')return curbStation(stage,x+dx,z+dz)
 const g=group(stage,x+dx,0,z+dz)
 const wood=['basket','tray','blades'].includes(type)
 for(const dx of [-.34,.34])for(const dz of [-.2,.2]){
  box(g,'iron',dx,.32,dz,.065,.64,.065);box(g,'rubber',dx,.035,dz,.12,.07,.12,.012)
 }
 box(g,wood?'wood':'teal',0,.65,0,.84,.10,.58,.032)
 box(g,'iron',0,.59,.23,.82,.07,.045)
 if(type==='tray'){
  box(g,'wood',0,.36,0,.76,.51,.48,.035)
  box(g,'oak',0,.45,.25,.70,.21,.035,.016)
  bar(g,'brass',[-.09,.46,.28],[.09,.46,.28],.022)
 }
 for(const dx of [-.35,.35])cyl(g,'brass',dx,.704,.2,.029,.014,.029,6)
 if(type==='vials'){
  box(g,'porcelain',0,.74,0,.73,.07,.26,.025)
  for(const dx of [-.24,0,.24]){cyl(g,'steel',dx,.74,0,.09,.08);cyl(g,'glass',dx,.88,0,.063,.24);cyl(g,'lake',dx,1.01,0,.068,.04)}
 }else if(type==='blades'){
  for(let j=0;j<4;j++){box(g,'steel',-.25+j*.16,.78,0,.086,.14,.30,.015);box(g,'orange',-.25+j*.16,.90,0,.044,.18,.22,.009)}
 }else{
  box(g,type==='tray'?'linen':'oak',0,.72,0,.71,.05,.44)
  for(const s of [-1,1]){box(g,'oak',s*.37,.80,0,.045,.20,.50,.01);box(g,'oak',0,.78,s*.24,.74,.15,.04,.008)}
 }
}
function aim(gaze,f){
 if(!stationsWithTools[f.p.kind]||f.t<=1||f.stroke||f.state.held!==null)return
 const [x,z]=stations[f.p.kind][1],u=Math.min(1,(f.t-1)*2)
 const [dx,dz]=workOffset(f.p.kind)
 // Keep the tray in the lower field of view as the operator moves sideways.
 if(f.p.id==='39-L2'){
  gaze.lerp({x:.46*f.x+.15,y:.47,z:2.09},u)
  return
 }
 if(f.p.id==='52-L2'){
  const delta=f.x-x
  gaze.lerp({x:x+dx+.82*delta,y:.72,z:z+dz+.45*Math.abs(delta)},u)
  return
 }
 gaze.lerp({x:x+dx,y:f.p.kind==='carousel'?.29:.78,z:z+dz},u)
}
export function studio(id,renderer,chooseView,extraDress,sideArm=false){
 if(!revised(id)){
  if(!extraDress)return frozen(id,renderer)
  return base(id,renderer,{cartLoad,movingFittings,panorama:chooseView,shipCrane:id.startsWith('20-'),dress(p,k,t){dress(p,k,t);extraDress(p,t)}})
 }
 return base(id,renderer,{cartLoad,movingFittings,sideArm,rescue:id.startsWith('17-')&&!!extraDress,panorama:chooseView||panorama,workLens(c,k){if(k==='lift')c.fov=43},aim,dress(p,k,t){dress(p,k,t,id);workSurface(p,k);if(k==='carousel')glassCanopy(p);extraDress?.(p,t)}})
}
