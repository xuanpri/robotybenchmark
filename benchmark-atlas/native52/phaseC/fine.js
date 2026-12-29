export function fine({n,start,end,count,idx,h=.5,jj=0},p) {
 if(site===42&&n===2){
  const w={n:3,p:0,a:Array(3).fill([0,0,.5]),frames:[Array(3).fill(.2)]}
  series([w],0)
  const probe=adapt(rig,site,3);probe.apply(w,0);probe.remove()
 }
 frameFullSync(jj);draw('full',false)
 const mount=adapt(rig,site,n),a=Array.from({length:n},()=>[0,0,h])
 globalThis.batch=(lo,hi)=>{
  const bytes=new Uint8Array((hi-lo)*idx.length*3)
  let k=0
  for(let j=lo;j<hi;j++){
   const u=start+j*(end-start)/count
   mount.apply({a,n,p,frames:[Array(n).fill(u)]},0)
   draw('full',false)
   const raw=data()
   for(const id of idx){bytes[k++]=raw[4*id+2];bytes[k++]=raw[4*id+1];bytes[k++]=raw[4*id]}
  }
  let b='';for(let i=0;i<bytes.length;i+=32768)b+=String.fromCharCode(...bytes.subarray(i,i+32768))
  return btoa(b)
 }
}
