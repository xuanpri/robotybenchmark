// Full prediction experiment only. Native gallery assets and clocks are unchanged.
import {T,box,group} from '../assets/kit'
const V=(...p)=>new T.Vector3(...p)
export function fitNative(run,r,s){
 const offsets={
  3:[0,-.056,0],4:[0,0,-.185],11:[0,-.025,0],16:[.1,0,-.49],
  17:[0,.045,0],18:[0,0,0],19:[0,0,.76],20:[0,.066,0],
  21:[0,0,0],28:[0,0,0],29:[0,.056,0],33:[0,0,.2],
  34:[0,0,0],35:[0,.09,.53],38:[0,0,.72],40:[0,0,.32],
  42:[0,0,.22],43:[0,0,.22],45:[0,0,.3],46:[0,0,0],52:[0,0,0]
 }
 if(!offsets[s])return
 const [dx,dy,dz]=offsets[s],deck=group(r.scene),draw=run.draw
 if(s===19)box(deck,'concrete',-.78,-.024,3.10,1.17,.06,1.46)
 if(s===20)box(deck,'oak',-1.6,.031,1.15,4.41,.073,1.45)
 if(s===21)box(deck,'iron',-1.34,-.013,2.59,.76,.027,.29)
 if(s===28)box(deck,'oak',-.58,-.019,.73,1.24,.043,.25)
 if(s===34)box(deck,'steel',1.92,-.021,1.21,.48,.048,.31)
 if(s===17)box(deck,'oak',-1,.021,1.15,5.1,.048,1.29)
 if(s===29)box(deck,'concrete',-.96,.026,1.95,3.85,.068,2.45)
 const movingArm=[3,4,19,33,35,38,40,42,43,45,46,52].includes(s)?r.link||r.boom:null
 run.draw=t=>{
  draw(t)
  const b=r.body,p=b.position
  p.x+=dx;p.y+=dy;p.z+=dz*(s===4?Math.max(0,1-Math.abs(t-2.5)*4):1)
  if(s===18){
   // Keep both wheels across the ramp, then steer onto the landing.
   const f=Math.max(0,Math.min(1,(-p.x-1.13)/.52))
   b.quaternion.slerp(new T.Quaternion().setFromAxisAngle(V(0,1,0),Math.PI/2),f)
  }
  if(movingArm){
   const arm=movingArm,axis=V(0,1,0),tip=axis.clone().applyQuaternion(arm.quaternion).multiplyScalar(arm.scale.y/2).add(arm.position)
   const d=tip.clone().sub(p);d.y=0;d.normalize()
   const shoulder=p.clone().addScaledVector(d,.31);shoulder.y+=.61
   const v=tip.clone().sub(shoulder)
   arm.position.copy(shoulder).lerp(tip,.5);arm.scale.y=v.length()
   arm.quaternion.setFromUnitVectors(axis,v.normalize())
  }
 }
}
