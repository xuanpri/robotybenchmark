// [observation point, blind workstation, panoramic eye] in metres, x/z on the floor.
export const stations={
 forklift:[[-2.9,2.5],[2.7,2.45],[6.3,7.2,9.5]],
 rack:[[-2.6,2.1],[2.9,1.9],[-6.4,4.7,8.1]],
 lift:[[2.6,2.8],[-2.65,2.5],[6,5.6,8]],
 parcel:[[-2.6,2.8],[2.85,2.55],[-3.7,7.4,8.1]],
 traffic:[[2.4,2.8],[-2.9,2.8],[-5.8,6,8.6]],
 walkway:[[-3.1,2.3],[2.9,2.6],[5.6,5.4,8.3]],
 crate:[[-3.2,2.6],[2.9,2.35],[-5.8,5.7,8.6]],
 ferry:[[2.7,2.45],[-3.0,2.35],[6.1,4.8,8.5]],
 transfer:[[-3,2.5],[2.85,2.45],[1.1,7.4,8.6]],
 crop:[[0,2.5],[3.1,2.65],[-6,5.8,8.2]],
 carousel:[[2.7,2.45],[-2.9,2.5],[6.3,4.9,8.5]],
 bottle:[[-2.7,2.7],[2.8,2.55],[-5.9,6.8,8.5]],
 curtain:[[-2.6,2.15],[2.8,2.2],[-4.9,4.25,7.2]],
 domino:[[-2.7,2.3],[2.75,2.4],[2.0,7.8,7.6]],
 tracer:[[2.6,2.5],[-2.9,2.4],[-3.8,5.9,7.8]]
}
export const waters=['crate','ferry','transfer','bottle']
export const dominoPoint=(i,j)=>[Math.min(j,6)*.37-2.35+Math.max(0,j-6)*.41,.85,-.72+(i?1:-1)*Math.max(0,j-5)*.22+(i?.11:-.11)]
export function aimYaw(from,to){return Math.atan2(to[0]-from[0],from[1]-to[1])}
export function flow(i,u){
 // Y junction: two upstream lobes converge at the gate, then share the discharge throat.
 const q=Math.min(1.5,Math.max(-1.4,u))
 return [q*1.95,.74,-.6-(i?1:-1)*Math.max(0,-q)*1.65]
}
