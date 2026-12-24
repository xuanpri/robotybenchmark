import {phase,clamp} from '../batches/completion/tasks'
import {replay} from '../batches/completion/runner'
import {rig} from '../batches/completion/scene'
import {device} from '../batches/sets-v4/scene'

const renderer=device()
// X/Z footprints of selected solid fixtures, in the same metres as the scene.
function footprints(w){
 const lanes=w.l2||['arms','gear','garage','queue','collapse'].includes(w.family)?[-1.52,1.52]:[-1.52]
 switch(w.family){
  case 'press':return [[0,-.94,5.52,1.22]]
  case 'forge':return lanes.map(x=>[x,-.90,1.89,.88])
  case 'arms':return lanes.map(x=>[x,-.90,1.0,1.0])
  case 'gear':return [[0,-.99,5.08,1.68]]
  case 'orchard':return lanes.map(x=>[x,-.90,1.95,1.65])
  case 'queue':return lanes.map(x=>[x,-.90,1.64,2.43])
  case 'collapse':return lanes.flatMap(x=>[-.76,.76].map(dx=>[x+dx,-.85,.11,3.28]))
  case 'swing':return lanes.flatMap(x=>[-.05,-1.75].map(z=>[x,z,.20,.20]))
  case 'spray':return lanes.map(x=>[x,-.90,.17,.17])
  case 'garage':return lanes.flatMap(x=>[-.79,.79].flatMap(dx=>[-2.36,-.14].map(z=>[x+dx,z,.20,.20])))
  default:throw Error(w.family)
 }
}
export function clearance(id){
 const e=replay(id,0),fixtures=footprints(e.w)
 let min=Infinity,closest,cartMin=Infinity,sweptMin=Infinity
 const radius=.34, cartRadius=.28
 const r=rig(e,renderer,sample=>{
  for(let tick=0;tick<=e.state().t*100;tick++){
   const t=tick/100,{base,tip,holding}=sample(t)
   for(const rect of fixtures){
    const dist=([x,,z])=>Math.hypot(Math.max(0,Math.abs(x-rect[0])-rect[2]/2),Math.max(0,Math.abs(z-rect[1])-rect[3]/2))
    const gap=dist(base)-radius
    if(gap<min){min=gap;closest={t,base,rect}}
    if(holding&&['garage','spray','swing','collapse'].includes(e.w.family))cartMin=Math.min(cartMin,dist(tip)-cartRadius)
   }
   if(e.w.family==='collapse'){
    for(const [i,x] of [-1.52,1.52].entries())for(let j=0;j<6;j++){
     const q=phase(e.w,i,t),limit=e.w.l2?.83:1.18,fall=clamp(8*(q-limit)-j*.24)
     const rz=-1.43*fall,rx=.64*clamp(6*q-j*.58)*(1-fall)
     const dx=-1.18*Math.sin(rz),dz=1.18*Math.sin(rx)*Math.cos(rz)
     for(const [pt,r] of holding?[[base,radius],[tip,cartRadius]]:[[base,radius]]){
      const px=pt[0]-(x-.55),pz=pt[2]-(-2.21+j*.48)
      const f=clamp((px*dx+pz*dz)/(dx*dx+dz*dz||1))
      sweptMin=Math.min(sweptMin,Math.hypot(px-f*dx,pz-f*dz)-r-.187)
     }
    }
   }
  }
 })
 r.dispose()
 return {id,seed:0,stepsPerSecond:100,chassisRadius:radius,cartRadius,min,sweptMin:Number.isFinite(sweptMin)?sweptMin:null,cartMin:Number.isFinite(cartMin)?cartMin:null,closest,fixtures}
}
