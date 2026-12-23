import {cameraSession} from './capture'
import {seeds,world,open} from './tasks'
const WIDTH=512,HEIGHT=320
function context(){const canvas=document.createElement('canvas');canvas.width=WIDTH;canvas.height=HEIGHT;return canvas.getContext('2d',{willReadFrequently:true})}
async function hash(bytes){return Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256',bytes)),x=>x.toString(16).padStart(2,'0')).join('')}
function changed(a,b,epsilon=10){
 let n=0;for(let i=0;i<a.length;i+=4)if(Math.max(Math.abs(a[i]-b[i]),Math.abs(a[i+1]-b[i+1]),Math.abs(a[i+2]-b[i+2]))>epsilon)n++
 return n
}
// Capture the exact public observation grid. Material substitution changes no
// geometry, camera, cast shadow, action or clock. A zero difference is strict.
export async function visual(item,counts,windows){
 const out=[],reasons=new Set(),ctx=context(),candidates=item.certificate
 if(!candidates)return {status:'INTERACTIVE',reasons:['NO_HEADLESS_CERTIFICATE'],frames:out}
 // Fit an image-history policy over every registered latent, before inspecting the selected pair.
 const bank=[]
 for(const seed of seeds){
  const s=cameraSession(item.id,item.level,seed,WIDTH,HEIGHT),history=[]
  try{for(let t=0;t<s.cutoff;t++){ctx.drawImage(s.pixels(t,'limited'),0,0);history.push(await hash(ctx.getImageData(0,0,WIDTH,HEIGHT).data))}}
  finally{s.close()}
  bank.push(history.join('.'))
 }
 const imageWitnesses=candidates.map(i=>{
   const matches=seeds.filter(j=>bank[i]===bank[j]),op=windows[i].find(x=>matches.every(j=>windows[j].some(y=>x[0]===y[0]&&x[1]===y[1])))
   if(!op){reasons.add('NO_IMAGE_HISTORY_WITNESS');return {matches,op:null}}
   const ep=open(world(item.id,item.level,i));while(ep.agent.observe().tick<op[0])ep.agent.execute({id:'wait'})
   const outcome=ep.agent.execute({id:'act'+op[1]}).packet.outcome;if(outcome!=='success')reasons.add('IMAGE_WITNESS_FAILED')
   return {matches,op,outcome}
 })
 const blindFrames=[new Set(),new Set()]
 const members=candidates.map(seed=>cameraSession(item.id,item.level,seed,WIDTH,HEIGHT))
 try{
  let historicalDifference=false,fullDifference=false
  const historySets=[new Set(),new Set()]
  const firstHiddenFull=[null,null],hiddenChanges=[false,false]
  for(let t=0;t<Math.max(...counts);t++){
   const images=[]
   for(const [j,s] of members.entries()){
    if(t>=counts[j]){images.push(null);continue}
    const pixels=(mode,mark)=>{ctx.drawImage(s.pixels(t,mode,mark),0,0);return ctx.getImageData(0,0,WIDTH,HEIGHT).data}
    const hidden=t>=s.cutoff,full=pixels('full',false),fullMask=changed(full,pixels('full',true))
    const targets=[]
    for(let n=0;n<s.targetCount;n++)targets.push(changed(full,pixels('full',n)))
    if(!targets.length||targets.some(n=>n<12))reasons.add('INSUFFICIENT_INDIVIDUAL_TARGET_COVERAGE')
    const limited=hidden?pixels('limited',false):full
    const limitedMask=hidden?changed(limited,pixels('limited',true),0):fullMask
    if(fullMask<32)reasons.add('INSUFFICIENT_FULL_TARGET_PIXELS')
    if(hidden&&limitedMask>0)reasons.add('VISIBLE_TARGET_IN_BLIND_BAY')
    const limitedHash=await hash(limited),fullHash=await hash(full)
    if(hidden){
      blindFrames[j].add(limitedHash)
      if(firstHiddenFull[j]===null)firstHiddenFull[j]=full
      else if(!hiddenChanges[j]&&changed(firstHiddenFull[j],full)>=16)hiddenChanges[j]=true
    }
    if(!hidden)historySets[j].add(fullHash)
    images.push({limitedHash,fullHash,fullMask,limitedMask,targets,limited,full,hidden})
   }
   if(images.every(Boolean)){
    const [a,b]=images
    if(a.hidden){
     if(a.limitedHash!==b.limitedHash)reasons.add('HIDDEN_PIXEL_MISMATCH')
     if(changed(a.full,b.full)>=16)fullDifference=true
    }else if(changed(a.full,b.full)>=16)historicalDifference=true
   }
   out.push({tick:t,members:images.map(v=>v&&{full:v.fullHash,limited:v.limitedHash,fullMask:v.fullMask,limitedMask:v.limitedMask,targets:v.targets})})
  }
  if(!historicalDifference||historySets.some(s=>s.size<2))reasons.add('WEAK_RENDERED_HISTORY')
  if(blindFrames.some(s=>s.size!==1))reasons.add('VARIABLE_BLIND_FRAME')
  if(!fullDifference)reasons.add('NO_FULL_CONTROL')
  if(hiddenChanges.some(v=>!v))reasons.add('NO_VISIBLE_HIDDEN_EVOLUTION_IN_FULL')
  return {imageWitnesses,hiddenChanges,resolution:[WIDTH,HEIGHT],members:candidates,status:reasons.size?'HEADLESS_VALIDATED':'VISUAL_VALIDATED',reasons:[...reasons],frames:out}
 }finally{members.forEach(x=>x.close())}
}
