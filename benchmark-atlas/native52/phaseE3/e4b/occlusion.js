// Conservative occlusion culling at the physical section through the gate
// hinges. Only opaque, closed, axis-aligned native boxes certify coverage.
const restoreRenderer=r.render
if(s===7){
 const plane=.1
 const worldBox=o=>new T.Box3().setFromObject(o)
 const boxes=[]
 const candidates=new Set()
 for(const obj of cue.flat())obj.traverse(o=>{if(o.isMesh&&!o.castShadow)candidates.add(o)})
 r.scene.updateMatrixWorld(true)
 r.scene.traverseVisible(o=>{
  if(!o.isMesh||candidates.has(o)||o.geometry.type!=='BoxGeometry')return
  const mat=o.material
  if(Array.isArray(mat)||!mat.visible||mat.transparent||mat.opacity!==1||!mat.depthWrite||mat.alphaTest||mat.alphaMap)return
  const a=o.matrixWorld.elements
  if([1,2,4,6,8,9].some(k=>a[k]!==0))return
  const b=worldBox(o)
  if(b.min.z<plane&&b.max.z>plane&&b.max.y-b.min.y>1.9)boxes.push(b)
 })
 function covered(o,cam){
  const c=cam.position,b=worldBox(o)
  if(c.z<=plane||b.max.z>=plane)return false
  // Perspective extrema of the entire AABB lie at vertices, since depth
  // is strictly positive. A union of closed panels must cover its extent.
  let l=Infinity,d=Infinity,h=-Infinity,u=-Infinity
  for(const z of [b.min.z,b.max.z]){
   const f=(c.z-plane)/(c.z-z)
   l=Math.min(l,c.x+(b.min.x-c.x)*f);h=Math.max(h,c.x+(b.max.x-c.x)*f)
   d=Math.min(d,c.y+(b.min.y-c.y)*f);u=Math.max(u,c.y+(b.max.y-c.y)*f)
  }
  const intervals=boxes.filter(q=>q.min.y<d&&q.max.y>u).sort((a,b)=>a.min.x-b.min.x)
  for(const q of intervals){
   if(q.min.x>l)return false
   l=Math.max(l,q.max.x)
   if(l>h)return true
  }
  return false
 }
 r.render=function(eye,...args){
  const cam=eye==='full'?r.full:r.limited,skip=[]
  r.scene.updateMatrixWorld(true)
  for(const o of candidates)if(o.visible&&covered(o,cam)){o.visible=false;skip.push(o)}
  try{return restoreRenderer.call(this,eye,...args)}
  finally{for(const o of skip)o.visible=true}
 }
}
