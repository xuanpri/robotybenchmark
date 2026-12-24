// [observation point, blind workstation, panoramic eye] in metres, x/z on the floor.
// Floor coordinates: observation, operating position and panorama.
export const stations={
 forklift:[[-2.9,2.8],[.75,1.48],[5,6.4,8.2]],
 rack:[[0,1.57],[0,1.57],[-4.7,5.1,6.5]],
 lift:[[-2.9,2.6],[-1.3,1.1],[5.9,5.1,7.7]],
 parcel:[[.65,1.05],[.65,1.05],[4.1,3.0,-6.65]],
 traffic:[[-3.4,2.45],[.75,1.42],[4.4,6.5,7.6]],
 walkway:[[-3.6,1.9],[-.2,1.16],[4.7,4.6,7.2]],
 crate:[[-3.0,.91],[.8,1.15],[5.4,3.3,-7.2]],
 ferry:[[-3.6,2.85],[-.6,1.75],[5.6,4.5,7.3]],
 transfer:[[-3.35,1.29],[.15,.85],[4.1,5.7,-7.8]],
 crop:[[0,1.83],[0,1.58],[-5.8,5.9,7.8]],
 carousel:[[0,1.68],[0,1.68],[3.4,2.35,7.8]],
 bottle:[[2.55,.87],[2.55,.87],[4.2,3.0,-6.9]],
 curtain:[[-1.45,1.08],[-1.45,1.08],[4.2,4.1,6]],
 domino:[[.75,1.12],[.75,1.12],[4.9,3.1,-6.5]],
 tracer:[[1.1,1.17],[1.1,1.17],[3.45,4.45,-7.2]]
}
export const stationary=new Set(['rack','parcel','carousel','bottle','curtain','domino','tracer'])
export const waters=['crate','ferry','transfer','bottle']
export const dominoPoint=(i,j)=>[Math.min(j,6)*.37-2.35+Math.max(0,j-6)*.41,.85,-.72+(i?1:-1)*Math.max(0,j-5)*.22]
export function aimYaw(from,to){return Math.atan2(to[0]-from[0],from[1]-to[1])}
export function flow(i,u){
 // Y junction: two upstream lobes converge at the gate, then share the discharge throat.
 const q=Math.min(1.5,Math.max(-1.4,u))
 return [q*1.95,.74,-.6-(i?1:-1)*Math.max(0,-q)*1.65]
}
