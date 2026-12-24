// A folded outer panel is pulled left, the rear one right. Both physical
// edges must clear the wrist, including the return stroke with the box.
export const clearance=.38
export function windowEdges(p,i,t){
 const period=p.arrivals[i]-1
 const outerPhase=3.1*(t-p.arrivals[i])/period
 const innerPhase=5.8*(t-p.arrivals[i]+.72)/period
 const gap=a=>.34+.30*Math.cos(a)
 return {outer:gap(outerPhase),inner:gap(innerPhase),outerPhase,innerPhase}
}
export function sustainedOpening(p,i,start,end){
 const a=windowEdges(p,i,start),b=windowEdges(p,i,end)
 // Test endpoints and every possible interior minimum of the periodic motion.
 const clear=k=>{
  const lo=a[k+'Phase'],hi=b[k+'Phase']
  const firstMin=Math.PI+2*Math.PI*Math.ceil((lo-Math.PI)/(2*Math.PI))
  return firstMin>hi&&Math.min(a[k],b[k])>=clearance
 }
 return {outer:clear('outer'),inner:clear('inner')}
}
