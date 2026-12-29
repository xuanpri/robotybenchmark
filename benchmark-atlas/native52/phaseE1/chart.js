// Calibrate against synthetic independent equipment settings only.
export function calibrate(n,j=0){
 frameFullSync(j);inspectLens(j);draw('full',false)
 const s=site,m=adapt(rig,s,n)
 globalThis.sweep=(spec)=>{
  let [i,kind,l,r,steps,h,p=0,t=j]=spec
  const u=Array.from({length:n},(_,v)=>s===50?[-2.3,.1,2.45][v]:s===36?-1.45+v*2:s===31||s===32?-.76:s===48?.05:.21)
  const a=u.map(()=>[0,0,.5])
  function at(x){
   if(kind==='h')a[i][2]=x
   else if(kind==='height'){a.forEach(o=>o[2]=h);u[0]=x}
   else if(kind==='angle')a[i][2]=.5+1.8*(.05-x)
   else {u[i]=x;a[i][2]=h}
   m.apply({a,n,p,frames:Array(5).fill(u)},t)
   draw('limited',false);return data()
  }
  const first=at(l),diff=new Uint8Array(first.length/4)
  for(let k=1;k<=16;k++){
   const raw=at(l+(r-l)*k/16)
   for(let i=0;i<diff.length;i++){
    const a=i*4
    diff[i]=Math.max(diff[i],Math.abs(raw[a]-first[a]),Math.abs(raw[a+1]-first[a+1]),Math.abs(raw[a+2]-first[a+2]))
   }
  }
  let idx=[]
  for(let i=0;i<diff.length;i++)if(diff[i]>=3)idx.push(i)
  if(idx.length>4800)idx=idx.filter((v,k)=>Math.floor(k*4800/idx.length)!==Math.floor((k-1)*4800/idx.length))
  globalThis.sliceRGB=(start,end)=>{
   const bytes=new Uint8Array((end-start)*idx.length*3)
   let b='',q=0
   for(let k=start;k<end;k++){
    const raw=at(l+(r-l)*k/steps)
    for(const a of idx){bytes[q++]=raw[4*a+2];bytes[q++]=raw[4*a+1];bytes[q++]=raw[4*a]}
   }
   for(let i=0;i<bytes.length;i+=32768)b+=String.fromCharCode(...bytes.subarray(i,i+32768))
   return btoa(b)
  }
  return idx
 }
 return draw('limited')
}
// Synthetic RGB sweeps only. No trajectory, score or world access.
export function probe(n,idx){
 frameFullSync(0);inspectLens(0);draw('full',false)
 const m=adapt(rig,site,n)
 globalThis.scan=(queries)=>{
  const bytes=new Uint8Array(queries.length*idx.length*3)
  let k=0
  for(const [u,h,p,j] of queries){
   const a=h.map(v=>[0,0,v])
   m.apply({a,n,p,frames:Array(5).fill(u)},j)
   draw('limited',false)
   const raw=data()
   for(const i of idx){bytes[k++]=raw[4*i+2];bytes[k++]=raw[4*i+1];bytes[k++]=raw[4*i]}
  }
  let b='';for(let i=0;i<bytes.length;i+=32768)b+=String.fromCharCode(...bytes.subarray(i,i+32768))
  return btoa(b)
 }
}
