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
