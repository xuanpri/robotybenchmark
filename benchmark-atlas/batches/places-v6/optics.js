import {studio,device,frame} from './scene'
import {oracle,replay} from './runner'
import {sites} from '../sets-v4/rules'
export const ids=Object.keys(sites).flatMap(n=>[n+'-L1',n+'-L2'])
const surface=document.createElement('canvas');surface.width=512;surface.height=320
const ctx=surface.getContext('2d',{willReadFrequently:true})
const dev=device()
function pixels(c){ctx.drawImage(c,0,0);return ctx.getImageData(0,0,512,320).data}
function delta(a,b,eps){let n=0;for(let j=0;j<a.length;j+=4)if(Math.abs(a[j]-b[j])>eps||Math.abs(a[j+1]-b[j+1])>eps||Math.abs(a[j+2]-b[j+2])>eps)n++;return n}
export function check(id,build=studio){
 const plan=oracle(id,0).plan,e=replay(id,0,plan),r=build(id,dev)
 const first=e.history.find(h=>!['observe','walk','wait'].includes(h.a))
 const tick=first.before.t*4,rows=[]
 function measure(f,eye,indices){r.sync(f);const normal=pixels(r.render(eye));return delta(normal,pixels(r.render(eye,indices)),eye==='limited'?0:10)}
 const targets=[0,1]
 try{
 const individual=(f,eye)=>{
  r.sync(f);const normal=pixels(r.render(eye));return targets.map(i=>delta(normal,pixels(r.render(eye,[i])),eye==='limited'?0:10))
 }
 for(let n=0;n<=tick;n++){
  const f=frame(e,n/4),limited=measure(f,'limited',targets),full=measure(f,'full',targets)
  rows.push({tick:n,limited,full,fullEach:individual(f,'full')})
 }
 const prefix=replay(id,0,plan.slice(0,e.history.indexOf(first))),f=frame(prefix,first.before.t)
 const boundary=measure(f,'limited',targets)
 r.sync(f);const open=pixels(r.render('limited'))
 const signalBoundary=targets.map(i=>delta(open,pixels(r.render('limited',[i],true)),0))
 // At the command seam a preloaded movie can already point at the next action.
 // Use the actual prefix observation for the decision, and keep the movie seam above.
 let onset=null
 if(!boundary)for(let j=tick-1;j>=4&&rows[j].limited===0;j--)onset=j
 const initial=individual(frame(e,0),'limited')
 const prior=replay(id,0,['observe'])
 r.sync(frame(e,0));const start=pixels(r.render('limited'))
 r.sync(frame(prior,prior.state().t));const end=pixels(r.render('limited'))
 const change=delta(start,end,10)
 const later=e.history.filter(h=>h.before.t>first.before.t&&!['walk','wait','observe'].includes(h.a)).map(h=>{
  const f=frame(e,h.before.t-.25)
  return {a:h.a,tick:h.before.t*4-1,limited:measure(f,'limited',targets),full:individual(f,'full')}
 })
 return {id,seed:0,plan,first:first.a,tick,initial,onset,boundary,signalBoundary,change,rows,later,success:e.state().outcome==='success'}

 }finally{r.dispose()}
}
