import items from '../../collection/inventory.json'
import additions from '../../batches/completion/published.json'
import {rig} from '../../batches/completion/scene'
import {replay as runNew,session} from '../../batches/completion/runner'
import {studio} from '../warehouse'
import {device,frame} from '../../batches/places-v6/scene'
import {replay,oracle} from '../../batches/places-v6/runner'
import {episode,oracle as original} from '../../embodied-v2/episode'
import {views} from '../../panorama-review/scene'
import {sensors} from '../../panorama-review/sensors'
import {enabled,decorate,galleryView} from '../range'
import {kitchen} from '../../batches/04-stall/scene'
import {oracle as cook} from '../../batches/sets-v4/kitchen-kernel'
const surface=document.createElement('canvas'),w=512,h=320
surface.width=w;surface.height=h
const ctx=surface.getContext('2d',{willReadFrequently:true})
const dev=device()
function pixels(c){ctx.drawImage(c,0,0);return ctx.getImageData(0,0,w,h).data}
function diff(a,b,eps,area=null,base=null){
 let sum=0
 for(let j=0;j<a.length;j+=4){
  if(area&&Math.max(Math.abs(area[j]-base[j]),Math.abs(area[j+1]-base[j+1]),Math.abs(area[j+2]-base[j+2]))<=10)continue
  if(Math.max(Math.abs(a[j]-b[j]),Math.abs(a[j+1]-b[j+1]),Math.abs(a[j+2]-b[j+2]))>eps)sum++
 }
 return sum
}
export function probe(id,seed=0){
 const freshKind=!!additions[id],item=items.find(r=>r.id===id),n=id.slice(0,2),l=+id.at(-1),old=item.legacy
 let e,s,sync,plan,count,status,prefix
 if(old){
  e=episode(old,l,seed);original(e);status=e.outcome()
  const [eye,at,fov]=galleryView(id,views[old]);s=sensors(e,w,h,{eye,at,fov},enabled(id)?p=>decorate(p,id):null)
  plan=e.segments.map(({action,start,end})=>({action,start,end}));count=s.targetCount;sync=t=>s.sync(e.sample(t))
 }else if(n==='04'){
  e=cook(l,seed);s=kitchen(l);status=e.outcome()
  sync=t=>s.sync(e.sample(t));count=2;plan=e.records.map(r=>({...r,action:r.id}))
 }else{
  const fresh=!!additions[id]
  e=fresh?runNew(id,seed):replay(id,seed,oracle(id,seed).plan)
  s=fresh?rig(e,dev):studio(id,dev);count=fresh?s.count:2
  sync=t=>s.sync(fresh?t:frame(e,t));status=e.state().status||e.state().outcome
  plan=e.history.map(r=>({action:r.a,start:r.before.t,end:r.after.t}))
  prefix=(i,t)=>{
   let a
   if(fresh){
    a=session(id,seed);for(const r of plan.slice(0,i))a.step(r.action)
    const g=rig(a,dev)
    try{g.sync(t);return diff(pixels(g.render('limited')),pixels(g.render('limited',all)),0)}finally{g.dispose()}
   }
   a=replay(id,seed,plan.slice(0,i).map(h=>h.action));s.sync(frame(a,t))
   return diff(pixels(s.render('limited')),pixels(s.render('limited',all)),0)
  }
 }
 const all=Array.from({length:count},(_,i)=>i),rows=[],index=plan.findIndex(r=>!['observe','wait','walk','prepare'].includes(r.action)),decision=plan[index].start*4
 const end=plan.at(-1).end*4,first={},last={}
 const sheet=document.createElement('canvas');sheet.width=384*4;sheet.height=120*Math.ceil((end+1)/4)
 const g=sheet.getContext('2d')
 try{
 for(let k=0;k<=end;k++){
  sync(k/4)
  const row={k}
  for(const eye of ['full','limited']){
   const c=s.render(eye),a=pixels(c)
   g.drawImage(c,k%4*384+(eye==='full'?0:192),Math.floor(k/4)*120,192,120)
   if(!k)first[eye]=a
   if(k>0)row[eye+'Delta']=diff(a,last[eye],10)
   last[eye]=a
   if(k===4)row[eye+'Change']=diff(a,first[eye],10)
   const eps=eye==='limited'?0:10
   if(old){
    row[eye]=all.map(i=>s.evidence(eye,s.render(eye),i,eps))
   }else{
    if(!freshKind && ['08','20','30','32','39','52'].includes(n)){
     row[eye+'Process']=all.map(i=>diff(a,pixels(s.render(eye,[i],true)),eps))
    }
    row[eye]=all.map(i=>{
     const b=pixels(s.render(eye,[i]))
     if(k===4)(row[eye+'Signal']??=[]).push(diff(a,first[eye],10,b,a))
     return diff(a,b,eps)
    })
   }
  }
  rows.push(row)
 }
 const boundary=prefix?prefix(index,decision/4):Math.max(...rows[decision].limited)
 return {id,status,plan,seed,decision,boundary,rows,image:sheet.toDataURL('image/webp',.91).split(',')[1]}
 }finally{s.dispose()}
}
