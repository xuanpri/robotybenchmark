import {buildVariants,type Variant} from './variants'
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
export const longPeriod=15
// Straight reference, single-gate examples and compound routes.
export const longCalibration=[2,5.2,4,3.5,2.9,2.4,2.2,7]
export const bend = path([4.95,4.37,4.5],[5.36,4.31,4.5],[6.1,4.16,4.01],[6.58,4,2.62],
  [6.58,3.65,-2.82],[6.05,3.6,-4.06],[5.31,3.56,-4.55],[4.9,3.51,-4.55])
export const back = path([4.9,3.51,-4.55],[1.55,3.48,-4.55],[.42,3.45,-4.08],[0,3.42,-3.23])
export const branches = [-1,1].map(s=>path([0,3.42,-3.23],[s*1.22,3.38,-2.65],[s*2.58,2.75,-1.97],[s*3,2.38,-1.53]))
export const chutes = slots.map(x=>{
  const start = Math.sign(x)*3
  return path([start,2.38,-1.53],[start+(x-start)*.48,2.34,-.85],[x,2.28,.06],[x,2.24,1.16])
})

// V2 inserts two switchbacks between the front deck and the exit tree.
export const extension = {
  approach: path([4.95,4.37,4.5],[5.36,4.31,4.5],[6.1,4.16,4.01],[6.58,4.08,2.62],
    [6.58,4.02,-9.7],[6.03,3.96,-11.1],[4.9,3.92,-11.75],[4.5,3.9,-11.75]),
  hairpin: path([-4.5,3.7,-11.75],[-4.91,3.695,-11.75],[-6.1,3.68,-11.14],[-6.7,3.66,-9.45],
    [-6.1,3.64,-7.76],[-4.91,3.625,-7.15],[-4.5,3.62,-7.15]),
  turn: path([3.9,3.54,-7.15],[4.18,3.537,-7.15],[4.84,3.53,-6.79],[5.22,3.52,-5.85],
    [4.84,3.52,-4.91],[4.18,3.512,-4.55],[3.9,3.51,-4.55]),
  returnLane: path([3.9,3.51,-4.55],[1.55,3.48,-4.55],[.42,3.45,-4.08],[0,3.42,-3.23]),
}

function rearGate(x:number,end:number,y:number,drop:number,z:number,threshold:number,retention:number){
  const direct=path([x,y,z],[end,y-drop,z])
  const arc=path(...[0,.18,.38,.62,.82,1].map(f=>{
    const lift=Math.min(1,Math.sin(Math.PI*f)*1.14)
    return [x+(end-x)*f,y-drop*f+.39*lift**3,z+Math.sign(x-end)*1.38*lift]
  }))
  return {direct,arc,threshold,retention}
}
export const rearGates=[
  rearGate(4.5,0,3.9,.1,-11.75,6.4,.925),
  rearGate(0,-4.5,3.8,.1,-11.75,6.3,.96),
  rearGate(-4.5,-.3,3.62,.04,-7.15,6.43,.98),
  rearGate(-.3,3.9,3.58,.04,-7.15,6.43,.99),
]

export function exitFor(choices:boolean[]){
  // Odd gates toggle the exit within a pair. Even gates toggle the pair.
  return choices.reduce((slot,raised,i)=>raised ? slot ^ (i%2+1) : slot,0)
}

export const variants=buildVariants(rearGates)

export function makeRun(speed:number, extended=false, variant?:Variant) {
  let v = speed, time = 0, length = 0
  const points = [{time,p:launch.getPointAt(0)}]
  // Frictionless energy along the track, with a speed loss at the angled pad.
  function roll(curve:CatmullRomCurve3) {
    length+=curve.getLength()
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
  function traverse(gate:typeof rearGates[number]){
    splits.push(time)
    const raised=v>=gate.threshold
    choices.push(raised)
    roll(raised ? gate.arc : gate.direct)
    if(raised) v*=gate.retention
  }
  gates.forEach((gate,i)=>{roll(links[i]);traverse(gate)})
  roll(links[2])
  if(variant){
    variant.gates.forEach((gate,i)=>{roll(variant.joins[i]);traverse(gate)})
    roll(variant.joins[4])
  } else if(extended){
    roll(extension.approach)
    rearGates.forEach((gate,i)=>{
      if(i===2) roll(extension.hairpin)
      traverse(gate)
    })
    roll(extension.turn)
    roll(extension.returnLane)
  } else {
    roll(bend)
    roll(back)
  }
  const first = time
  // The two downstream diverters start in their default positions for each ball.
  const slot=exitFor(choices)
  roll(branches[Math.floor(slot/2)])
  const second = time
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
  return {length,choices,splits,first,second,drop,arrival,slot,at}
}

export type Frame = {ball:Vector3,catcher:number,target:boolean,lower:number,result?:number}
export function move(from:number,to:number,seconds:number) {
  return from+Math.sign(to-from)*Math.min(Math.abs(to-from),catcherSpeed*seconds)
}
