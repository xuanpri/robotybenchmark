// Synthetic RGB sweeps only. No trajectory, score or world access.
export function probe(n,idx){
 frameFullSync(0);draw('full',false)
 const m=adapt(rig,site,n)
 globalThis.scan=(queries)=>{
  const bytes=new Uint8Array(queries.length*idx.length*3)
  let k=0
  for(const [u,h,p,j] of queries){
   const a=h.map(v=>[0,0,v])
   m.apply({a,n,p,frames:Array(5).fill(u)},j)
   draw('full',false)
   const raw=data()
   for(const i of idx){bytes[k++]=raw[4*i+2];bytes[k++]=raw[4*i+1];bytes[k++]=raw[4*i]}
  }
  let b='';for(let i=0;i<bytes.length;i+=32768)b+=String.fromCharCode(...bytes.subarray(i,i+32768))
  return btoa(b)
 }
}
