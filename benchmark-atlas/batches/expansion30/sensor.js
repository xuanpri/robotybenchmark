import {frame} from './scene'
const copy=document.createElement('canvas');copy.width=512;copy.height=320
const ctx=copy.getContext('2d',{willReadFrequently:true})
export function read(studio,eye,masked=[]){ctx.drawImage(studio.render(eye,masked),0,0);return ctx.getImageData(0,0,512,320)}
export function agent(e,studio){
 function observe(){studio.sync(frame(e));return read(studio,'limited')}
 return {observe,actions:()=>e.actions(),execute(a){const r=e.step(a);return {accepted:r.accepted,outcome:e.state().outcome,image:observe()}}}
}
export function diff(a,b,threshold=10){let n=0;for(let j=0;j<a.data.length;j+=4)if(Math.max(Math.abs(a.data[j]-b.data[j]),Math.abs(a.data[j+1]-b.data[j+1]),Math.abs(a.data[j+2]-b.data[j+2]))>threshold)n++;return n}
export async function digest(im){return Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256',im.data)),v=>v.toString(16).padStart(2,'0')).join('')}
