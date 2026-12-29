// Appended in memory to session.js by the audit bundle only.
function focus(arr){
 const [o,b,d]=arr,h=o.children
 switch(site){
 case 3:return [o]
 case 5:return [h.at(-1)]
 case 8:return [b]
 case 13:return [h[0]]
 case 20:return [b]
 case 21:return [b]
 case 22:return [h[1]]
 case 23:case 38:return [h[0]]
 case 25:return h.slice(1)
 case 26:return h.filter((_,i)=>i%2)
 case 28:case 45:case 47:return [h[1]]
 case 30:return h.filter(x=>x.userData.ripe)
 case 32:return [o,d]
 case 33:return [h[1]]
 case 40:return h.slice(1)
 case 49:return [h[0],h[2]].filter(Boolean)
 case 51:return [h[1]]
 case 52:return h.slice(0,9)
 default:return arr
 }
}
export function probes(ws,j){
 const {scene,renderer:R,full:C}=rig
 frameFullSync(j);draw('full',false)
 const mount=adapt(rig,site,ws[0].n)
 const groups=mount.cue.map(focus)
 if([34,48].includes(site))groups.push([rig.targets[0]])
 const flat=new Map(),bg=scene.background,fog=scene.fog,sh=R.shadowMap.enabled
 const mats=Array.from({length:5},(_,i)=>new T.MeshBasicMaterial({color:new T.Color(i*.2,0,0),side:T.DoubleSide,toneMapped:false}))
 const rt=new T.WebGLRenderTarget(512,320),buf=new Uint8Array(512*320*4)
 const rows=[]
 for(const w of ws){
  mount.apply(w,j)
  if(site===41)draw('full',false)
  const ids=new Map()
  groups.forEach((a,i)=>a.forEach(o=>o.traverse(k=>{if(k.isMesh)ids.set(k,i+1)})))
  const saved=[]
  scene.traverse(k=>{
   if(!k.isMesh&&!k.isLine&&!k.isPoints)return
   const idx=ids.get(k)||0
   saved.push([k,k.material,k.layers.mask])
   k.layers.mask=!k.layers.test(C.layers)?0:!idx&&(k.material?.transparent&&k.material.opacity<.65||!k.isMesh)?0:1<<idx
   k.material=mats[idx]
  })
  scene.background=null;scene.fog=null;R.shadowMap.enabled=false;R.setRenderTarget(rt)
  const old=C.layers.mask
  function mask(bits){
   C.layers.mask=bits;R.render(scene,C);R.readRenderTargetPixels(rt,0,0,512,320,buf)
  }
  mask(31)
  const spans=groups.map(()=>[])
  for(let y=0;y<320;y++){
   let last=0,start=0
   for(let x=0;x<=512;x++){
    const k=x===512?0:Math.round(buf[((319-y)*512+x)*4]/51)
    if(k!==last){if(last)spans[last-1].push(y*512+start,x-start);start=x;last=k}
   }
  }
  const sizes=groups.map((_,i)=>{
   mask(2<<i);let size=0
   for(let k=0;k<buf.length;k+=4)if(buf[k])size++
   return size
  })
  rows.push({g:w.g,i:w.index,j,sizes,spans})
  C.layers.mask=old;R.setRenderTarget(null);R.shadowMap.enabled=sh;scene.background=bg;scene.fog=fog
  for(const [k,m,l] of saved){k.material=m;k.layers.mask=l}
 }
 mount.remove();rt.dispose();mats.forEach(m=>m.dispose())
 return rows
}
