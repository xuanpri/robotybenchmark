import {frameFull} from "./full-camera"
import {original} from '../collection/app'
import {T} from '../assets/kit'
import {fitNative} from './fit-native'
import {adapt} from './variables'
let run,rig,site,times
const canvas=document.createElement('canvas');canvas.width=512;canvas.height=320
const ctx=canvas.getContext('2d',{willReadFrequently:true})
const round=x=>+x.toFixed(5),v=x=>x.toArray().map(round)
function describe(o){
 const box=new T.Box3().setFromObject(o)
 return [o.type,...v(o.position),o.children.length, ...v(box.getSize(new T.Vector3())), ...v(box.getCenter(new T.Vector3()))]
}
function draw(eye,encode=true){
 const c=rig.render(eye);ctx.drawImage(c,0,0)
 return encode&&canvas.toDataURL().split(',')[1]
}
function pose(){return [rig.body,rig.full,rig.limited].map(o=>[...v(o.position),...v(o.quaternion),o.fov??0])}
export function init(id){
 site=+id;run=original(id+'-L2');rig=globalThis.nativeRig;fitNative(run,rig,site)
 const acts=run.commands().map(x=>[x.action,x.start,x.end])
 const last=site===41?2:site===50?4:3
 times=[0,.25,.75,1,last]
 run.draw(0);rig.scene.updateMatrixWorld(true)
 return {acts:acts.slice(0,4),times,kind:rig.kind||rig.w?.family,targets:rig.targets.map(describe),moving:rig.moving?.children.map(describe),props:rig.props?.map(describe),fixtures:rig.env?.fixtures.map(x=>x.length),body:describe(rig.body)}
}
export function baseline(){
 return times.map(t=>{run.draw(t);return {t,pose:pose(),full:draw('full'),limited:draw('limited')}})
}
const data=()=>ctx.getImageData(0,0,512,320).data
function count(a,b){let sum=0;for(let k=0;k<a.length;k+=4)if(Math.abs(a[k]-b[k])+Math.abs(a[k+1]-b[k+1])+Math.abs(a[k+2]-b[k+2])>30)sum++;return sum}
function state(o){return JSON.stringify([...o.position.toArray(),...o.quaternion.toArray(),...o.scale.toArray(),o.visible,o.material?.uuid,o.material?.color?.getHex()])}
function frameFullSync(j){run.draw(times[j]);frameFull(rig,site)}
export function series(jobs,j){
 frameFullSync(j);const ref=draw('full'),base=data(),p=JSON.stringify(pose()),snap=new Map()
 rig.scene.traverse(o=>snap.set(o,state(o)))
 const a=adapt(rig,site,jobs[0].n),rows=[]
 for(const w of jobs){
  a.apply(w,j)
  const png=draw('full'),im=data(),check=true
  const centres=[];const visible=check?a.cue.map(arr=>{
   const prior=arr.map(o=>o.visible);arr.forEach(o=>o.visible=false)
   draw("full",false);const alt=data(),v=count(im,alt);if(j===0){let x=0,y=0;for(let k=0;k<alt.length;k+=4)if(Math.abs(im[k]-alt[k])+Math.abs(im[k+1]-alt[k+1])+Math.abs(im[k+2]-alt[k+2])>30){x+=(k/4)%512;y+=Math.floor(k/2048)}centres.push([Math.round(x/v),Math.round(y/v)])};arr.forEach((o,k)=>o.visible=prior[k]);return v
  }):null
  const staticOK=Array.from(snap).every(([o,x])=>a.changed.has(o)||state(o)===x)
  rows.push({g:w.g,i:w.index,j,png,visible,centres,staticOK,pose:p===JSON.stringify(pose()),diff:count(base,im)})
 }
 a.remove();const restore=draw('full')===ref
 return rows.map(row=>({...row,restore}))
}
