// A split dose of two dyes. Time is the arrival time at the shared sampler.
// The two inlet valves are mechanically linked: only one can be throttled.
export const lag=.70,halfWidth=2.4
export function mixture(p,route,t){
 const incoming=p.arrivals.map(peak=>Math.max(0,1-Math.abs(t-peak)/halfWidth))
 const amounts=incoming.map((v,i)=>v*(route===i?.5:1))
 const volume=amounts[0]+amounts[1],amber=volume?amounts[0]/volume:0
 return {incoming,amounts,volume,amber,match:volume>=.86&&Math.abs(amber-.5)<=.03}
}
export const spout=[2.48,.86,-.24],cupRack=i=>[i?2.64:.58,.81,.44]
export function branch(i){
 const z=-.94-i*1.4
 return [[-3,.98,z],[-1.18,.98,z],[-.57,1.32,z],[.55,1.32,z],[.55,.98,z],[1.45,.98,z],[1.98,1.54,-1.64]]
}
export function pulse(p,i,t){
 // Equal centre at the 1 s observation. The faster pulse is also wider in space.
 const rate=.79/(p.arrivals[i]-lag-1)
 return {u:.21+(t-1)*rate,radius:.27*rate}
}
