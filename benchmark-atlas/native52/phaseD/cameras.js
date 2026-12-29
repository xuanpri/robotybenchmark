// Appended to the in-memory native session. Both views share this exact state.
export function capture(worlds,j,correct=false){
 frameFullSync(j);if(correct)inspectLens(j);draw('full',false)
 const m=adapt(rig,site,worlds[0].n),rows=[]
 for (const w of worlds){
  m.apply(w,j)
  const state=JSON.stringify(pose()),full=draw('full'),png=draw('limited'),base=data()
  const seen=m.cue.map(arr=>{
   const old=arr.map(x=>x.visible)
   for(const a of arr)a.visible=false
   draw('limited',false);const v=count(data(),base)
   arr.forEach((a,i)=>a.visible=old[i])
   return v
  })
  if(state!==JSON.stringify(pose()))throw Error('pose drift')
  rows.push({id:w.id,g:w.g,i:w.index,j,png,full,seen})
 }
 m.remove();draw('full',false)
 return rows
}
export function lens(w,j){
 frameFullSync(j);const m=adapt(rig,site,3);m.apply(w,j);draw('limited')
 const box=new T.Box3(),objects=m.cue.map(arr=>{const b=new T.Box3();for(const o of arr)b.expandByObject(o);box.union(b);return v(b.getCenter(new T.Vector3()))})
 const r=[pose()[2],v(rig.limited.getWorldDirection(new T.Vector3())),objects,v(box.getSize(new T.Vector3()))];m.remove();return r
}
// Fixed inspection mast and departure gaze per site. No target tracking.
const early={
 50:[-2.76,2.72,.47,-1.93,1.48,-.2,94],
 4:[0,2.81,-1.48,0,1.49,.15,73],6:[-2.24,1.69,1.45,-2.5,1.35,.21,92],
 7:[-2.9,4.64,2.8,.05,1,-.85,76],11:[-2.45,3.08,2.05,-1,1,-.83,94],
 13:[.55,1.92,2.2,-1.6,2.35,.3,94],19:[-.78,2.91,2.53,.85,.4,-.9,77],
 32:[0,2.98,1.68,0,1.9,-.75,80],35:[2.55,4.2,-1.45,-1.88,.3,-1.87,36],
 46:[-.35,2.24,1.12,.16,1.08,-.5,82],52:[1.1,5.42,1.17,.17,1.3,-1.31,50]
}
const late={4:[0,1.915,1.16,0,1,2.4,66],10:[.65,1.48,1.05,1.8,.77,1.5,64],13:[-1.84,1.5,2.05,-1.58,.85,3.1,54],18:[-.6,1.48,1.75,.1,.86,2.55,64],31:[-2.3,1.03,2.99,-3.4,.87,3.4,57]}
function inspectLens(j){
 const a=(j===4?late:early)[site]
 if(!a)return
 const c=rig.limited;c.position.set(...a.slice(0,3));c.lookAt(...a.slice(3,6));c.fov=a[6];c.updateProjectionMatrix();c.updateMatrixWorld()
}
export function candidate(w,j,eye){
 early[site]=eye
 return capture([w],j,true)[0].seen
}
