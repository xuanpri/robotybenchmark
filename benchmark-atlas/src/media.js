import {cameraSession} from './capture'
export {cameraSession}
export function movie(id,level,seed){
 const s=cameraSession(id,level,seed,544,340),out=document.createElement('canvas')
 out.width=1088;out.height=384;const ctx=out.getContext('2d')
 const end=s.frames.at(-1).tick
 return {end,frames:s.frames,frame(t){
   ctx.fillStyle='#203337';ctx.fillRect(0,0,out.width,out.height)
   for(const [i,mode] of ['full','limited'].entries()){
     ctx.drawImage(s.pixels(t,mode,false,true),i*544,0)
     ctx.fillStyle='#e9e5d4';ctx.font='bold 15px monospace';ctx.fillText(i?'LIMITED CAMERA':'FULL CAMERA',i*544+15,366)
   }
   ctx.font='14px monospace';ctx.fillStyle='#a5c5ba'
   ctx.fillText('T '+t+'  /  '+(t===end?s.frames.at(-1).outcome.toUpperCase():s.choice&&t>=s.choice.start?'COMMITTED':t>=s.cutoff?'DECISION':'OBSERVATION'),762,366)
   return out.toDataURL('image/jpeg',.88).split(',')[1]
 },close:s.close}
}
