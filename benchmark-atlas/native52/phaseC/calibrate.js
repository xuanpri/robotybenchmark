// Synthetic calibration chart. No access to experiments, worlds, answers or object masks.
export function chart(n){
 frameFullSync(0);draw('full',false)
 const m=adapt(rig,site,n),s=site,slots=[]
 let [lo,hi,count]=({1:[0,.41,103],7:[-.8,.52,132],12:[-.8,.52,132],15:[-.8,.5,130],22:[-.8,.5,130],20:[-.44,.76,480],24:[-.44,.76,480],28:[-.44,.76,360],25:[-.72,.72,144],27:[0,.65,130],29:[-.8,.5,130],31:[-1.06,-.28,156],32:[-1.06,-.28,156],33:[-.8,.5,130],34:[0,.65,130],36:[-1.82,3,241],41:[-.47,.77,124],42:[-.47,.77,124],43:[-.47,.77,124],44:[-.47,.77,124],47:[-1,1,160],50:[-2.89,2.89,289]})[s]||[-.44,.76,120]
 for(let i=0;i<n;i++){
  if(!i||![31,32,34].includes(s)){
   const hs=[17,35].includes(s)?[.25,.75]:[.5]
   for(const h of hs)slots.push([i,'u',lo,hi,count,h])
   if(s===1)slots.push([i,'p',lo,hi,count,.5])
  }
  if([2,20,21,23,24,28,31,34,49,52].includes(s)||(s===25&&i===2)||(!i&&s===3))slots.push([i,'h',.1,.9,80,.5])
 }
 globalThis.shot=(k,start,end)=>{
  const [i,kind,l,r,steps,b]=slots[k],pics=[]
  for(let j=start;j<end;j++){
   const x=l+(r-l)*j/steps
   const a=Array.from({length:n},()=>[0,0,.5])
   const u=Array.from({length:n},(_,v)=>s===50?[-2.3,.1,2.45][v]:s===36?-1.45+v*2:s===31||s===32?-.76:.21)
   if(kind==='h')a[i][2]=x
   else {u[i]=x;a[i][2]=b}
   m.apply({a,n,p:+(kind==='p'),frames:[u]},0)
   pics.push(draw('full'))
  }
  return pics
 }
 return slots
}
