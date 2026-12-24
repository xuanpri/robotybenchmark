import {device} from '../sets-v4/scene'
import {rig} from './scene'
import {replay,session} from './runner'
const dev=device(),surface=document.createElement('canvas');surface.width=512;surface.height=320
const ctx=surface.getContext('2d',{willReadFrequently:true})
function read(c){ctx.drawImage(c,0,0);return ctx.getImageData(0,0,512,320).data}
function delta(a,b,eps){let n=0;for(let j=0;j<a.length;j+=4)if(Math.abs(a[j]-b[j])>eps||Math.abs(a[j+1]-b[j+1])>eps||Math.abs(a[j+2]-b[j+2])>eps)n++;return n}
export function inspect(id){
 const e=replay(id,0),r=rig(e,dev),all=Array.from({length:r.count},(_,i)=>i)
 const first=e.history.find(h=>!['observe','prepare','wait'].includes(h.a)),tick=first.before.t*4,rows=[],pictures={}
 const picture=(name,t)=>{r.sync(t);const c=document.createElement('canvas');c.width=1024;c.height=320;const g=c.getContext('2d');g.drawImage(r.render('full'),0,0);g.drawImage(r.render('limited'),512,0);pictures[name]=c.toDataURL('image/webp',.92).split(',')[1]}
 try{
 r.sync(0);const start=read(r.render('limited')),thumb=r.render('full').toDataURL('image/webp',.88).split(',')[1]
 r.sync(1);const change=delta(start,read(r.render('limited')),10)
 for(let k=0;k<=tick;k++){r.sync(k/4)
  const full=read(r.render('full')),fullEach=all.map(j=>delta(full,read(r.render('full',[j])),10)),total=delta(full,read(r.render('full',all)),10)
  const limited=read(r.render('limited')),leak=delta(limited,read(r.render('limited',all)),0);rows.push({k,fullEach,total,limited:leak})}
 const prefix=session(id,0);for(const h of e.history){if(h===first)break;prefix.step(h.a)}
 const m=rig(prefix,dev);m.sync(prefix.state().t);const boundary=delta(read(m.render('limited')),read(m.render('limited',all)),0);m.dispose()
 let onset=null;if(!boundary)for(let j=tick-1;j>=4&&!rows[j].limited;j--)onset=j
 picture('initial',0);picture('history',1);picture('decision',(tick-1)/4);picture('hidden',(onset??tick)/4)
 const later=[];for(const h of e.history.filter(h=>h.before.t>first.before.t&&!['wait','deliver'].includes(h.a))){const k=h.before.t*4-1;picture('step-'+k,k/4);const a=read(r.render('full'));later.push({k,action:h.a,fullEach:all.map(i=>delta(a,read(r.render('full',[i])),10))})}
 picture('delivery',e.state().t)
 const pass=change>=16&&rows[0].limited>=32&&onset!==null&&rows.every(row=>row.total>=32&&Math.min(...row.fullEach)>=12)&&e.state().status==='success'
 return {data:{id,seed:0,tick,first:first.a,onset,boundary,change,rows,later,outcome:e.state().status,plan:e.history.map(h=>({action:h.a,start:h.before.t,end:h.after.t})),pass},pictures,thumb}
 }finally{r.dispose()}
}
