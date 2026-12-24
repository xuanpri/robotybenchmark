// The same cup moves from the side counter to the gripper, the carousel and back.
import {T,mesh} from '../../assets/kit'
import {group,ring,cyl} from './fittings'
import {phase,clamp,mix} from './tasks'
const blend=(a,b,f)=>a.map((v,i)=>mix(v,b[i],f))
export function coffeeService(scene,e,plan){
 const cup=group(scene)
 const profile=[[0,0],[.14,0],[.18,.035],[.205,.29],[.197,.31],[.176,.31],[.155,.06],[0,.06]]
 const shell=mesh(cup,new T.LatheGeometry(profile.map(([r,y])=>new T.Vector2(r,y)),40),'porcelain',0,0,0)
 const handle=ring(cup,'lake',.207,.165,0,.092,.027)
 handle.scale.y=1.12
 const coffee=cyl(cup,'#563423',0,.07,0,.159,.015)
 cup.traverse(o=>{o.castShadow=false})
 const supply=plan.point([2.83,.84,2.72])
 const slot=(i,t)=>{const a=(phase(e.w,i,t)-1)*2.6+i*Math.PI;return [1.25*Math.cos(a),1.22,-.65+1.25*Math.sin(a)]}
 return {dispose:()=>shell.geometry.dispose(),sync(t,pose){
  const grab=e.history.find(h=>h.a==='prepare'),lock=e.history.find(h=>['left','right'].includes(h.a))
  const serve=e.history.find(h=>h.a==='deliver')
  const lane=Number(lock?.a==='right')
  // Hold the cup in front of the optical head, on the operator side of the counter.
  const direction=[pose.aim[0]-pose.base[0],pose.aim[2]-pose.base[2]]
  const length=Math.hypot(...direction)||1
  const carried=[pose.base[0]+.55*direction[0]/length,.99,pose.base[2]+.55*direction[1]/length]
  let pos=supply,gripped=false
  if(grab&&t>=grab.before.t){
   const f=clamp((t-grab.before.t)/(grab.after.t-grab.before.t))
   if(f>.82){pos=blend(supply,carried,(f-.82)/.18);gripped=true}
  }
  if(lock&&t>=lock.before.t){
   const f=clamp((t-lock.before.t)/(lock.after.t-lock.before.t))
   pos=blend(carried,slot(lane,t),clamp((f-.45)/.40));gripped=f<1
  }
  if(serve&&t>=serve.before.t){
   const f=clamp((t-serve.before.t)/(serve.after.t-serve.before.t))
   pos=blend(slot(lane,Math.min(t,serve.before.t+.5)),carried,clamp((f-.25)/.45));gripped=f>=.25
  }
  if(grab&&t>=grab.before.t+.75*(grab.after.t-grab.before.t)){
   pose.aim=[pos[0],pos[1]+.15,pos[2]]
  }
  cup.position.fromArray(pos)
  if(gripped)pose.tip=[pos[0]+.22,pos[1]+.17,pos[2]]
  else if(lock&&t>=lock.after.t)pose.tip=carried
  const filling=e.history.find(h=>e.w.l2?h.a.startsWith('nozzle'):h===lock)
  // L1 places and fills in one command. Pour only after the cup reaches the slot.
  const pourStart=filling&&(e.w.l2?filling.before.t:filling.before.t+.85*(filling.after.t-filling.before.t))
  const fill=filling?clamp((t-pourStart)/(filling.after.t-pourStart)):0
  coffee.visible=fill>0;coffee.position.y=.069+.19*fill;coffee.scale.x=coffee.scale.z=1+.07*fill
 }}
}
