import { CatmullRomCurve3, Vector3 } from 'three'

export const radius = .31
export const slots = [-4.5,-1.5,1.5,4.5]
export const catcherSpeed = 1.5
export const tolerance = .38
export const calibration = [2,4,6,8]
const g = 9.81
const path = (...points:number[][]) => new CatmullRomCurve3(points.map(p=>new Vector3(...p)))

// The working span carries the incoming ball in front of both lower junctions.
export const launch = path([-5.95,5.65,.35],[-5.95,4.85,4.5])
export const bridge = path([-5.95,4.85,4.5],[4.95,4.37,4.5])
// Two independent speed gates share the load-bearing straight lane.
// The banked bypasses return to the same deck through different dampers.
const deck = (u:number)=>bridge.getPointAt(u)
const section = (a:number,b:number)=>path(deck(a).toArray(),deck(b).toArray())
function bypass(a:number,b:number,rise:number){
  return path(...[0,.18,.38,.62,.82,1].map(f=>{
    const p=deck(a+(b-a)*f)
    const lift=Math.min(1,Math.sin(Math.PI*f)*1.14)
    return [p.x,p.y+rise*lift**3,p.z-1.26*lift]
  }))
}
export const gates=[
  {start:.10,end:.47,threshold:5.9,retention:.73,rise:.66},
  {start:.53,end:.90,threshold:5.3,retention:.95,rise:.48}
].map(gate=>({...gate,direct:section(gate.start,gate.end),arc:bypass(gate.start,gate.end,gate.rise)}))
const links=[section(0,.1),section(.47,.53),section(.9,1)]
export const catchHeight=2.46
export const period=9.5
export const bend = path([4.95,4.37,4.5],[5.36,4.31,4.5],[6.1,4.16,4.01],[6.58,4,2.62],
  [6.58,3.65,-2.82],[6.05,3.6,-4.06],[5.31,3.56,-4.55],[4.9,3.51,-4.55])
export const back = path([4.9,3.51,-4.55],[1.55,3.48,-4.55],[.42,3.45,-4.08],[0,3.42,-3.23])
export const branches = [-1,1].map(s=>path([0,3.42,-3.23],[s*1.22,3.38,-2.65],[s*2.58,2.75,-1.97],[s*3,2.38,-1.53]))
export const chutes = slots.map(x=>{
  const start = Math.sign(x)*3
  return path([start,2.38,-1.53],[start+(x-start)*.48,2.34,-.85],[x,2.28,.06],[x,2.24,1.16])
})

export function makeRun(speed:number) {
  let v = speed, time = 0
  const points = [{time,p:launch.getPointAt(0)}]
  // Frictionless energy along the track, with a speed loss at the angled pad.
  function roll(curve:CatmullRomCurve3) {
    const n = Math.ceil(curve.getLength()*50)
    for(let i=1;i<=n;i++) {
      const p = curve.getPointAt(i/n)
      const prev = points.at(-1)!.p
      const next = Math.sqrt(v*v+2*g*(prev.y-p.y))
      time += 2*prev.distanceTo(p)/(v+next)
      points.push({time,p})
      v = next
    }
  }
  roll(launch)
  v *= .9
  const choices:boolean[]=[]
  const splits:number[]=[]
  gates.forEach((gate,i)=>{
    roll(links[i])
    splits.push(time)
    const raised=v>=gate.threshold
    choices.push(raised)
    roll(raised ? gate.arc : gate.direct)
    if(raised) v*=gate.retention
  })
  roll(links[2])
  roll(bend)
  roll(back)
  const first = time
  // Each upstream fork sets one downstream diverter for this ball.
  // The same observable pair always produces the same exit.
  const side = Number(choices[1])
  roll(branches[side])
  const second = time
  const slot = 2*side+Number(choices[0])
  roll(chutes[slot])
  const drop = time
  const fall = Math.sqrt(2*(2.24+radius-catchHeight)/g)
  const arrival = drop+fall
  function at(t:number){
    if(t>=drop){
      const u = Math.min(1,(t-drop)/fall)
      return new Vector3(slots[slot],2.24+radius-.5*g*(u*fall)**2,1.16+.81*u)
    }
    let a=0,b=points.length-1
    while(b-a>1){
      const mid=(a+b)>>1
      if(points[mid].time<=t) a=mid
      else b=mid
    }
    const p=points[a],q=points[b]
    const ball=p.p.clone().lerp(q.p,(t-p.time)/(q.time-p.time))
    ball.y+=radius
    return ball
  }
  return {choices,splits,first,second,drop,arrival,slot,at}
}

export type Frame = {ball:Vector3,catcher:number,target:boolean,lower:number,result?:number}
export function move(from:number,to:number,seconds:number) {
  return from+Math.sign(to-from)*Math.min(Math.abs(to-from),catcherSpeed*seconds)
}
