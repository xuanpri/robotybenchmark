// Uniform calibration axes, independent of seeds, actions, or labels.
export function calibrate(n,start,end,scale=2000,one=false){
 frameFullSync(1);inspectLens(1);draw('full',false)
 const m=adapt(rig,1,n)
 const image=(u,e)=>{
  m.apply({a:u.map(()=>[12,.05,.5]),p:1,n,frames:[u,u]},1)
  draw(e,false);return data()
 }
 const base=Array(n).fill(.16),results=[]
 for(const e of (one?['full']:['full','limited'])){
  const ref=image(base,e)
  const cols=base.map((_,i)=>{
   const select=[]
   const probes=[0,.08,.28,.385].map(q=>image(base.map((b,k)=>k===i?q:b),e))
   for(let j=0;j<ref.length;j+=4){
    if(probes.some(x=>Math.max(...[0,1,2].map(h=>Math.abs(x[j+h]-ref[j+h])))>16))select.push(j/4)
   }
   return select
  })
  const idx=[...new Set(cols.flat())],rgb=Bufferless(idx.length*3*(end-start))
  let pos=0
  for(let k=start;k<end;k++){
   const im=image(Array(n).fill(k/scale),e)
   for(const j of idx){rgb[pos++]=im[4*j+2];rgb[pos++]=im[4*j+1];rgb[pos++]=im[4*j]}
  }
  let bytes=''
  for(let i=0;i<rgb.length;i+=16384)bytes+=String.fromCharCode(...rgb.subarray(i,i+16384))
  results.push({e,idx,cols,bytes:btoa(bytes)})
 }
 m.remove()
 return results
}
function Bufferless(n){return new Uint8Array(n)}
