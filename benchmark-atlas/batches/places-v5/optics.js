import {studio,device,frame} from '../sets-v4/scene'
import {oracle,replay} from '../sets-v4/runner'
import {sites} from '../sets-v4/rules'
export const ids=Object.keys(sites).flatMap(n=>[n+'-L1',n+'-L2'])
const surface=document.createElement('canvas');surface.width=512;surface.height=320
const ctx=surface.getContext('2d',{willReadFrequently:true})
const dev=device()
function pixels(c){ctx.drawImage(c,0,0);return ctx.getImageData(0,0,512,320).data}
function delta(a,b,eps){let n=0;for(let j=0;j<a.length;j+=4)if(Math.abs(a[j]-b[j])>eps||Math.abs(a[j+1]-b[j+1])>eps||Math.abs(a[j+2]-b[j+2])>eps)n++;return n}
export function check(id){
 const plan=oracle(id,0).plan,e=replay(id,0,plan),r=studio(id,dev)
 const first=e.history.find(h=>!['observe','walk','wait'].includes(h.a))
 const tick=first.before.t*4,rows=[]
 function measure(f,eye,indices){r.sync(f);const normal=pixels(r.render(eye));return delta(normal,pixels(r.render(eye,indices)),eye==='limited'?0:10)}
 const targets=[0,1]
 try{
 for(let n=0;n<=tick;n++){const f=frame(e,n/4);rows.push({tick:n,limited:measure(f,'limited',targets),full:measure(f,'full',targets)})}
 const prefix=replay(id,0,plan.slice(0,plan.indexOf(first.a))),f=frame(prefix,first.before.t)
 const boundary=measure(f,'limited',targets)
 let onset=null
 for(let j=tick;j>=1&&rows[j].limited===0;j--)onset=j
 if(boundary||onset>=tick)onset=null
 const initial=targets.map(i=>measure(frame(e,0),'limited',[i]))
 return {id,seed:0,plan,first:first.a,tick,initial,onset,boundary,rows,success:e.state().outcome==='success'}
 }finally{r.dispose()}
}
