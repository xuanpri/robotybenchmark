import {replay,oracle} from '../../batches/places-v6/runner.js'
import {frame} from '../../batches/sets-v4/scene.js'
import {targetBase} from '../../batches/sets-v4/interaction.js'
import {writeFileSync} from 'node:fs'
const records=[]
for(const level of [1,2])for(let seed=0;seed<8;seed++){
 const id='12-L'+level,plans=[]
 function visit(path){
  const e=replay(id,seed,path)
  if(e.state().outcome!=='running'){plans.push(path);return}
  for(const a of e.actions())visit([...path,a])
 }
 if(process.argv[2]==='branches')visit([]);else plans.push(oracle(id,seed).plan)
 for(const plan of plans){const e=replay(id,seed,plan)
 let min=Infinity,worst
 for(let tick=0;tick<=e.state().t*100;tick++){
  const t=tick/100,f=frame(e,t),sx=Math.sin(f.pushYaw),cz=Math.cos(f.pushYaw)
  const bodies=[[f.x,f.z,.45,.45],[f.x+.73*sx,f.z+.73*cz,.41*Math.abs(cz)+.63*Math.abs(sx),.41*Math.abs(sx)+.63*Math.abs(cz)]]
  const vehicles=[0,1].map(i=>{const [x,,z]=targetBase(e.p,i,t);return [x,z,.61,.37]})
  vehicles.push([-1.68+.24,.05,1.29,.48])
  for(const [x,z,hx,hz] of bodies)for(const [i,[cx,cz,cw,cd]] of vehicles.entries()){
   const gap=Math.max(Math.abs(x-cx)-cw-hx,Math.abs(z-cz)-cd-hz)
   if(gap<min){min=gap;worst={t,i,x,z,cx,cz}}
  }
 }
 records.push({id,seed,min,worst,plan})
 }
}
writeFileSync('style-review/12/'+process.argv[2]+'.json',JSON.stringify(records,null,2))
console.log(records.length,'trajectories; smallest signed separation',Math.min(...records.map(r=>r.min)))
if(process.argv[2]!=='before'&&records.some(r=>r.min<=0))process.exitCode=1
