import {box,bar,crate} from './fittings'
import {clamp} from './tasks'

// The east siding ends at x=3.9. Both ramps lead to the same high road
// outside the stop block. Deck top is the wheel height used by the replay.
const south=1.39,north=-2.61,outer=4.97,rise=.64
export function roadHeight(x,z){
 if(z>-.13)return rise*clamp((x-2.36)/1.94)
 if(z<-1.90)return rise*clamp((x-.40)/3.90)
 return x>4.25?rise:.17*clamp(Math.min((.05-z)/.43,(z+2.12)/.43))
}
export function siding(p){
 box(p,'marine',4.95,-.25,-.59,1.49,.24,5.32,.045)
 box(p,'concrete',outer,.22,-.61,1.32,.68,5.32,.036)
 box(p,'iron',outer,.60,-.61,1.34,.08,5.32)
 for(let j=0;j<17;j++)box(p,'concrete',outer,.644,-3.11+j*.31,1.29,.008,.299)
 for(const x of [4.34,5.60]){
  for(const z of [-3.16,-2.12,-1.09,0,1.03,1.98])bar(p,'teal',[x,.61,z],[x,1.11,z],.043)
  for(const y of [.84,1.11])bar(p,'teal',[x,y,x<outer?-2.02:-3.16],[x,y,x<outer?.78:1.98],.036)
 }
 for(const [a,z] of [[2.36,south],[.40,north]]){
  const span=4.30-a,tilt=Math.atan2(rise,span)
  box(p,'concrete',a+span/2,rise/2-.065,z,Math.hypot(span,rise),.13,1.25).rotation.z=tilt
  for(const sign of [-1,1]){
   const edge=z+sign*.59
   bar(p,'teal',[a,.083,edge],[4.30,rise+.083,edge],.061)
   bar(p,'brass',[a,.45,edge],[4.30,rise+.45,edge],.035)
   for(let j=1;j<=5;j++){
    const x=a+span*j/5
    bar(p,'teal',[x,-.055,edge],[x,rise*j/5+.45,edge],.046)
   }
   bar(p,'teal',[4.30,rise+.45,edge],[sign*z>0?5.60:4.35,rise+.45,edge],.036)
  }
  for(let j=0;j<12;j++)box(p,'steel',a+span*(j+.5)/12,rise*(j+.5)/12+.004,z,.042,.01,1.03).rotation.z=tilt
 }
 for(const z of [-1.53,-.53])bar(p,'iron',[3.21,.15,z],[3.82,.76,z],.065)
 box(p,'orange',3.81,.76,-1.03,.15,.18,1.29)
 for(const z of [-.6,-1.03,-1.46])box(p,'milk',3.81,.76,z,.16,.19,.15)
 for(const [z,sg] of [[-.165,-1],[-1.905,1]])box(p,'oak',-1.38,.072,z,1.12,.025,.462).rotation.x=sg*Math.atan(.17/.43)
 box(p,'concrete',-.55,.006,north,1.97,.02,1.14)
 for(const x of [-3.51,-2.31]){
  for(const z of [-3.02,-2.05])bar(p,'teal',[x,0,z],[x,1.61,z],.06)
 }
 box(p,'teal',-2.91,1.63,-2.52,1.55,.13,1.32)
 box(p,'wood',-2.91,.09,-2.52,1.41,.18,1.12)
 crate(p,-3.25,.18,-2.56,.44)
}
export function railPose(from,a,f,route){
 // Continue rolling through the unload command. Follow the bend with both axles.
 const path=a==='right'?[from,[2.36,0,south],[outer,0,south],[outer,0,north],[-1.38,0,north]]:
  a==='left'?[from,[-1.38,0,1.15],[-1.38,0,north]]:[from,[-1.68,0,north]]
 const at=u=>{
  const [x,,z]=route(path,clamp(u))
  return [x,roadHeight(x,z),z]
 }
 const base=at(f),ahead=at(f+.035),rear=at(f-.035)
 const theta=Math.atan2(ahead[0]-rear[0],ahead[2]-rear[2])
 const travel=Math.PI+Math.atan2(Math.sin(theta-Math.PI),Math.cos(theta-Math.PI))*clamp(f*7)
 const yaw=a==='deliver'?-Math.PI/2:travel+(a==='left'?Math.PI/2*clamp((f-.91)/.09):0)
 const x=base[0]+.51*Math.sin(yaw),z=base[2]+.51*Math.cos(yaw)
 const tip=[x,.56+roadHeight(x,z),z]
 return {base,tip,aim:[x,tip[1]+.05,z]}
}
