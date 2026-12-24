import {open} from './adapter'
import {T} from '../assets/kit'
import {rig} from '../batches/completion/scene'
import {studio} from '../style-review/warehouse'
import {device,frame} from '../batches/places-v6/scene'
import {views} from '../panorama-review/scene'
import {sensors} from '../panorama-review/sensors'
import {enabled,decorate,galleryView} from '../style-review/range'
import {kitchen} from '../batches/04-stall/scene'
let renderer
const canvas=document.createElement('canvas'),ctx=canvas.getContext('2d',{willReadFrequently:true})
function setup(id,seed,path){
 const u=open(id,seed),{e,kind,old,level}=u
 for(const a of path)u.step(a)
 let s
 if(old){
  const [eye,at,fov]=galleryView(id,views[old])
  s=sensors(e,512,320,{eye,at,fov},enabled(id)?p=>decorate(p,id):null)
 }else if(kind==='stall')s=kitchen(level)
 else {renderer??=device();s=kind==='completion'?rig(e,renderer):studio(id,renderer)}
 const sync=t=>s.sync(old||kind==='stall'?e.sample(t):kind==='completion'?t:frame(e,t))
 function render(eye,i){
  const c=s.render(eye,old||i==null?[]:[i])
  if(old&&i!=null)s.evidence(eye,c,i,eye==='full'?10:0)
  ctx.drawImage(c,0,0)
  return ctx.getImageData(0,0,512,320).data
 }
 return {u,s,sync,render}
}
const diff=(a,b,j)=>Math.max(Math.abs(a[j]-b[j]),Math.abs(a[j+1]-b[j+1]),Math.abs(a[j+2]-b[j+2]))
function shape(a,b,eps,prev,union){
 let x0=512,y0=320,x1=-1,y1=-1,n=0,sx=0,sy=0,xx=0,yy=0,xy=0,change=0,red=0,green=0,blue=0
 for(let j=0;j<a.length;j+=4)if(diff(a,b,j)>eps){
  const x=(j>>2)%512,y=Math.floor(j/2048)
  if(union)union[j>>2]=1
  x0=Math.min(x0,x);x1=Math.max(x1,x);y0=Math.min(y0,y);y1=Math.max(y1,y)
  n++;sx+=x;sy+=y;xx+=x*x;xy+=x*y;yy+=y*y;red+=a[j];green+=a[j+1];blue+=a[j+2]
  if(prev&&diff(a,prev,j)>10)change++
 }
 if(!n)return {n:0}
 const x=sx/n,y=sy/n
 return {n,x,y,w:x1-x0+1,h:y1-y0+1,border:x0===0||x1===511||y0===0||y1===319,change,rgb:[red/n,green/n,blue/n],angle:90/Math.PI*Math.atan2(2*(xy/n-x*y),xx/n-x*x-yy/n+y*y)}
}
const hash=async a=>Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256',a)),x=>x.toString(16).padStart(2,'0')).join('')
function mechanics(s){
 const {body,scene}=s
 scene.updateMatrixWorld(true)
 const ray=new T.Raycaster(),meshes=[]
 s.staticSet.traverseVisible(o=>{if(o.isMesh&&!o.material.transparent)meshes.push(o)})
 const p=body.position
 const gaps=[-.30,.30].map(dx=>{
  const pt=body.localToWorld(new T.Vector3(dx,.005,0))
  ray.set(pt.clone().add(new T.Vector3(0,.13,0)),new T.Vector3(0,-1,0));ray.far=1.6
  const hit=ray.intersectObjects(meshes,false)[0]
  return hit?pt.y-hit.point.y:null
 })
 const centre=body.localToWorld(new T.Vector3(0,.43,0))
 ray.far=.26*body.scale.x
 let near=0
 for(const v of [[1,0,0],[-1,0,0],[0,0,1],[0,0,-1]]){
  ray.set(centre,new T.Vector3(...v));if(ray.intersectObjects(meshes,false).length)near++
 }
 return {pos:p.toArray(),gaps,near}
}
function measure(q,t,eye,prev,iso=false){
 q.sync(t)
 const {s,render}=q,a=render(eye),mask=new Uint8Array(512*320)
 const groups=s.groups.map((g,i)=>{
  const row=shape(a,render(eye,i),eye==='full'?10:0,prev,mask)
  if(iso&&row.n){
   const off=[],keep=new Set(g)
   s.scene.traverse(o=>{if(o.isMesh&&o.visible&&!keep.has(o)&&!o.children.length){off.push(o);o.visible=false}})
   try{row.isolated=shape(render(eye),render(eye,i),10).n}finally{for(const o of off)o.visible=true}
  }
  return row
 })
 return {a,groups,total:mask.reduce((a,b)=>a+b,0)}
}
export async function run(id,plans,cfg){
 canvas.width=512;canvas.height=320
 const timeline=[],samples=[],branches=[],early=[],base=plans[0]
 let meshes=0,triangles=0,scale=0
 for(const {seed,log} of plans){
  const j=log.findIndex(r=>r[4].length>1),prefix=log.slice(0,j<0?log.length-1:j).map(x=>x[1])
  const q=setup(id,seed,prefix),t=q.u.clock(),sample={seed,t,prefix,history:[]}
  try{
   let last
   for(const tick of [...new Set([0,...log.slice(0,prefix.length).map(r=>r[2])])]){
    q.sync(tick)
    const a=q.render('limited')
    if(tick===1)early.push(a)
    sample.history.push({tick,hash:await hash(a)})
    last=a
   }
   sample.current=sample.history.at(-1).hash
   sample.mask=q.s.groups.map((g,i)=>shape(last,q.render('limited',i),0).n)
   samples.push(sample)
  }finally{q.s.dispose()}
 }
 const distances=early.map(a=>early.map(b=>{let n=0;for(let j=0;j<a.length;j+=4)if(diff(a,b,j)>10)n++;return n}))
 for(const path of [base.plan,...base.extra]){
  const q=setup(id,0,path),end=q.u.clock(),oracle=path===base.plan
  const phys=[]
  try{
   if(oracle){
    q.s.scene.traverse(o=>{if(o.isMesh){meshes++;triangles+=(o.geometry.index?.count??o.geometry.attributes.position.count)/3}})
    scale=q.s.body.scale.x
   }
   let first,firstL
   const key=new Set([0,1,end,...base.log.map(x=>x[0])])
   for(let k=0;k<=end*cfg.hz;k++){
    const t=k/cfg.hz
    q.sync(t)
    phys.push(mechanics(q.s))
    if(!oracle&&t!==end)continue
    const f=measure(q,t,'full',first,oracle&&[0,1,samples[0].t].includes(t))
    if(!first)first=f.a
    const row={k,full:f.groups,total:f.total}
    if(key.has(t)||!oracle){
     const l=measure(q,t,'limited',firstL)
     if(!firstL)firstL=l.a
     row.limited=l.groups
    }
    if(oracle)timeline.push(row)
    else if(t===end)branches.push({path,status:q.u.status(),end,row,phys})
   }
   if(oracle)branches.unshift({path,status:q.u.status(),end,phys})
   if(end!==q.u.clock())throw Error('Camera changed clock')
  }finally{q.s.dispose()}
 }
 return {timeline,samples,distances,branches,meshes,triangles,scale}
}
