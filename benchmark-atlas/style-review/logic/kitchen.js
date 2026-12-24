import {group,box,bar,ring,cyl} from '../../assets/kit'
import {clamp} from '../../batches/completion/tasks'
const lerp=(a,b,u)=>a.map((x,j)=>x+(b[j]-x)*clamp(u))
// Carry the actual enamel cup from the upper shelf. In L2 the two burners
// still need separate actions. Filling happens only after both are off.
export function milkService(scene,e,plan){
 const cup=group(scene),home=plan.point([2.80,1.29,2.98])
 cyl(cup,'porcelain',0,.115,0,.107,.23,.13)
 ring(cup,'steel',0,.23,0,.13,.012).rotation.x=Math.PI/2
 ring(cup,'lake',.143,.135,0,.070,.022)
 cyl(cup,'teal',0,.231,0,.112,.009)
 const fill=cyl(cup,'milk',0,.242,0,.112,.012)
 const prep=e.history.find(h=>h.a==='prepare'),deliver=e.history.find(h=>h.a==='deliver')
 const fraction=(t,h)=>h?clamp((t-h.before.t)/(h.after.t-h.before.t)):0
 return(t,pose)=>{
  const a=fraction(t,prep),b=fraction(t,deliver)
  const carried=[pose.base[0]-.25,1.02,pose.base[2]-.43]
  const pos=lerp(lerp(home,carried,(a-.79)/.21),home,(b-.69)/.31)
  cup.position.fromArray(pos);fill.visible=b>.12
  if(a>.46&&a<1||b>0){
   const handle=[pos[0]+.143,pos[1]+.135,pos[2]]
   const u=b?clamp(b*5):clamp((a-.46)/.32)
   pose.tip=lerp(pose.tip,handle,u);pose.aim=lerp(pose.aim,handle,u)
  }
 }
}
