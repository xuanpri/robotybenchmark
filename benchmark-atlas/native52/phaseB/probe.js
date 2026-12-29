// Appended to session.js only by the stage B inspector.
const V=(...a)=>new T.Vector3(...a),B=()=>new T.Box3()
const box6=b=>[...v(b.min),...v(b.max)]
function meshBox(o){return B().setFromObject(o,true)}
function meshes(root){
 const m=[]
 root.traverseVisible(k=>{if(k.isMesh&&k.layers.test(rig.full.layers))m.push(k)})
 return m
}
function allOther(){
 const own=new Set(meshes(rig.body))
 return meshes(rig.scene).filter(o=>!own.has(o)&&!(o.material.transparent&&o.material.opacity<.65)&&!o.userData.puff)
}
function hit(list,origin,dir,far){
 const ray=new T.Raycaster(origin,dir,0,far);ray.layers.mask=rig.full.layers.mask
 return ray.intersectObjects(list,false)[0]
}
function support(list,p){
 const h=hit(list,p.clone().add(V(0,.12,0)),V(0,-1,0),1.62)
 return h?[round(p.y-h.point.y),h.object.geometry.type,h.object.material.color.getHexString(),v(h.point)]:null
}
function bodyB(){
 rig.body.visible=true;rig.scene.updateMatrixWorld(true)
 const b=rig.body,L=allOther()
 const wheels=[0,2].map(i=>{
  const o=b.children[i],bb=meshBox(o),p=bb.getCenter(V());p.y=bb.min.y
  return {p:v(p),hit:support(L,p)}
 })
 const cuts=[]
 for(const [h,r] of [[.42,.148],[1,.136]]){
  const c=b.localToWorld(V(0,h,0))
  for(const axis of [V(1,0,0),V(0,1,0),V(0,0,1)]){
   const x=hit(L,c.clone().addScaledVector(axis,-r),axis,2*r)
   if(x)cuts.push([h,x.object.geometry.type,x.object.material.color.getHexString(),v(x.point),box6(meshBox(x.object)),x.object.geometry.parameters?.radiusTop??null])
  }
 }
 return {pos:v(b.position),wheels,cuts}
}
export function nativeB(){
 const out=[]
 for(let k=0;k<=4*times[4];k++){
  const t=k/4
  run.draw(t)
  const b=bodyB()
  run.draw(Math.max(t-1e-4,0));const left=v(rig.body.position)
  run.draw(Math.min(t+1e-4,times[4]));const right=v(rig.body.position)
  out.push({t,...b,left,right})
 }
 return out
}
function nodes(m){
 const a=m.cue.map(g=>g.slice())
 if([34,48].includes(site))a.push([rig.targets[0]])
 return a
}
function record(m,w,j){
 rig.scene.updateMatrixWorld(true)
 const groups=nodes(m)
 const all=groups.map(g=>[...new Set(g.flatMap(meshes))])
 const L=[6,7,8,10,11,12,14,15,20,23,36,51].includes(site)?allOther():[]
 const objs=all.map((ms,k)=>{
  const roots=groups[k],q=B(),parts=[]
  for(const o of ms){
   const b=meshBox(o);q.union(b)
   const geom=o.geometry,ty=geom.type
   const pos=o.getWorldPosition(V()),sc=o.getWorldScale(V())
   const dims=b.getSize(V())
   const d=geom.parameters||{}
   const rounded=ty==='RoundedBoxGeometry'||ty==='BoxGeometry'
   const sphere=ty==='SphereGeometry'
   const rad=sphere?Math.min(...sc.toArray())*d.radius:rounded?Math.min(d.width*sc.x,d.height*sc.y,d.depth*sc.z)/2:ty==='CylinderGeometry'?Math.min(d.radiusTop*sc.x,d.radiusBottom*sc.x,d.radiusTop*sc.z,d.radiusBottom*sc.z,d.height*sc.y/2):0
   parts.push([ty,geom.attributes.position.count,...box6(b),...v(pos),round(rad),o.material.color.getHexString(),...v(sc),...v(o.getWorldQuaternion(new T.Quaternion()))])
  }
  let gap
  if(L.length&&ms.length){
   const own=new Set(ms),other=L.filter(o=>!own.has(o))
   const base=site===8?meshBox(roots[1]):site===51?meshBox(roots[0].children[1]):q
   const p=base.getCenter(V());p.y=base.min.y
   gap=support(other,p)
  }
  return {root:roots.map(o=>[o.type,o.children.length,...v(o.getWorldPosition(V()))]),bounds:box6(q),gap,parts}
 })
 return {id:String(site).padStart(2,'0')+'-'+w.g+'-'+w.index,j,objects:objs,shared:new Set(all.flat()).size!==all.flat().length}
}
export function examine(worlds,j,revised){
 const out=[]
 for(const n of [3,2]){
  frameFullSync(j);rig.body.visible=true
  const jobs=Object.entries(worlds).filter(([g])=>+g[1]===n).flatMap(([g,a])=>a.map(w=>({...w,g})))
  const m=adapt(rig,site,n)
  const ids=g=>g.flatMap(o=>{const a=[];o.traverse(x=>{if(x.isMesh)a.push(x)});return a})
  const refs=nodes(m).map(ids)
  for(const w of jobs){
   m.apply(w,j)
   const row=record(m,w,j)
   row.body=bodyB()
   row.stable=nodes(m).every((g,k)=>ids(g).length===refs[k].length&&ids(g).every((x,i)=>refs[k][i]===x))
   out.push(row)
  }
  for(const w of jobs.slice().reverse()){
   m.apply(w,j)
   const row=record(m,w,j),first=out.find(a=>a.id===row.id)
   first.replay=JSON.stringify(first.objects)===JSON.stringify(row.objects)
  }
  m.remove()
  if(n===3&&revised){
   frameFullSync(j)
   const pass=adapt(rig,site,n)
   for(const w of jobs)pass.apply(w,j)
   pass.remove()
  }
 }
 return out
}
