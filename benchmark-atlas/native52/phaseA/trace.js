
export function trace(w,j,k){
 frameFullSync(j);draw('full',false)
 const mount=adapt(rig,site,w.n);mount.apply(w,j)
 const {scene,full:C}=rig
 scene.updateMatrixWorld(true)
 const groups=mount.cue.map(focus);if(site===34)groups.push([rig.targets[0]])
 const target=new Set();groups[k].forEach(a=>a.traverseVisible(b=>{if(b.isMesh)target.add(b)}))
 const models=[];scene.traverseVisible(o=>{if(o.isMesh&&o.layers.test(C.layers)&&(!o.material.transparent||o.material.opacity>=.65||target.has(o))){o.material.side=T.DoubleSide;models.push(o)}})
 const rc=new T.Raycaster(),stats={}
 rc.layers.mask=C.layers.mask
 const list=[...target]
 for(const o of list){
  const pos=o.geometry.attributes.position
  for(let l=0;l<pos.count;l+=Math.max(1,Math.floor(pos.count/50))){
   const pt=new T.Vector3().fromBufferAttribute(pos,l).applyMatrix4(o.matrixWorld).project(C)
   rc.setFromCamera(pt,C)
   const q=rc.intersectObjects(models,false)[0]?.object
   if(!q||target.has(q))continue
   const b=new T.Box3().setFromObject(q),key=[q.geometry.type,...b.getCenter(new T.Vector3()).toArray().map(x=>+x.toFixed(3)),...b.getSize(new T.Vector3()).toArray().map(x=>+x.toFixed(2))].join(',')
   stats[key]=(stats[key]||0)+1
  }
 }
 return Object.entries(stats).sort((a,b)=>b[1]-a[1]).slice(0,5)
}
