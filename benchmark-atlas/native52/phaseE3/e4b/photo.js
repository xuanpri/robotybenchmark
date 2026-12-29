// Only the four early Limited RGB inputs and the optical estimates enter this fit.
export function optimize(n,j){
 frameFullSync(j);inspectLens(j);draw('full',false)
 const m=adapt(rig,site,n)
 globalThis.align=({pixels,start,h,p})=>{
  const target=Uint8Array.from(atob(pixels),c=>c.charCodeAt(0))
  const a=h.map(v=>[0,0,v])
  const score=u=>{
   m.apply({a,n,p,frames:Array(5).fill(u)},j)
   draw('limited',false)
   const b=data();let loss=0
   for(let k=0,r=0;k<b.length;k+=4,r+=3){
    const v=Math.abs(b[k]-target[r])+Math.abs(b[k+1]-target[r+1])+Math.abs(b[k+2]-target[r+2])
    loss+=Math.min(140,v)
   }
   return loss
  }
  const axes=start.map((_,i)=>start.map((_,l)=>+(i===l)))
  if(site===20){axes[0][1]=1;axes[1][0]=-1}
  let x=start,loss=score(x),initial=loss
  for(const step of (site===20?[.008,.004,.002,.001,.0005,.00025,.000125,.0000625]:[.0008,.0004,.0002,.0001,.00005,.000025,.0000125])){
   if(loss===0)break
   for(const axis of axes){
    const prev=x
    for(const sign of [-1,1]){
     const u=prev.map((z,i)=>z+sign*step*axis[i])
     const cost=score(u)
     if(cost<loss){loss=cost;x=u}
    }
   }
  }
  return {x,initial,loss}
 }
}
export function precise(n,j){
 frameFullSync(j);inspectLens(j);draw('full',false)
 const m=adapt(rig,site,n)
 globalThis.align=({pixels,start,h,p,eye,alt})=>{
  const target=Uint8Array.from(atob(pixels),c=>c.charCodeAt(0))
  const x=start.slice()
  const score=()=>{
   m.apply({a:h.map(v=>[0,0,v]),n,p,frames:Array(5).fill(x)},j)
   draw(eye,false)
   const b=data();let loss=0
   for(let k=0,r=0;k<b.length;k+=4,r+=3)loss+=Math.min(180,Math.abs(b[k]-target[r])+Math.abs(b[k+1]-target[r+1])+Math.abs(b[k+2]-target[r+2]))
   return loss
  }
  let loss=score(),initial=loss
  function search(arr,i,values){
   let best=arr[i]
   for(const v of values){
    arr[i]=v;const c=score()
    if(c<loss){loss=c;best=v}
   }
   arr[i]=best
  }
  if(site===32){
   for(const d of [.0006,.0003,.00015,.000075,.0000375,.00001875]){
    search(x,0,[x[0]-d,x[0]+d])
    for(let i=0;i<n;i++)search(h,i,[h[i]-d*10,h[i]+d*10])
   }
  }else{
   for(let i=0;i<n;i++){
    if(site===52||site===35)search(x,i,alt[i].filter(v=>Math.abs(v-x[i])>.0001))
    if(site===35&&x[i]>.465)search(x,i,Array.from({length:17},(_,k)=>.47+.012*k))
   }
   for(const d of (site===52?[.004,.002,.001,.0005,.00025,.000125,.0000625,.00003125,.000015625,.0000078125]:[.016,.008,.004,.002,.001,.0005,.00025,.000125,.0000625])){
    if(!loss)break
    for(let i=0;i<n;i++)search(x,i,[x[i]-d,x[i]+d])
   }
  }
  return {x,h,initial,loss}
 }
}
