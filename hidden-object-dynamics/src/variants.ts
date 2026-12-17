import {CatmullRomCurve3,Vector3} from 'three'

type Point=[number,number]
type Span=[Point,Point,number]
type Plan={name:string, spans:Span[], links:Point[][]}
const plans:Plan[]=[
  {
    name:'V3 · Grand horseshoe',
    spans:[[[8,-4],[8,-10],-1],[[5.4,-13],[.6,-13],-1],[[-.6,-13],[-5.4,-13],-1],[[-8,-10],[-8,-4],-1]],
    links:[
      [[6.4,4.2],[7.7,2.9],[8,.8]],
      [[7.8,-11.3],[6.8,-12.6]],
      [],
      [[-6.8,-12.6],[-7.8,-11.3]],
      [[-7.85,-3.1],[-7.1,-2.58],[-6.1,-2.75],[-4.35,-4.55],[-2,-4.8],[-.55,-4.38]]
    ]
  },
  {
    name:'V4 · Folded comb',
    spans:[[[8,-7],[8,-12],1],[[3,-12],[3,-7],1],[[-2,-7],[-2,-12],1],[[-7,-12],[-7,-7],1]],
    links:[
      [[6.5,4.2],[7.65,3],[8,.5]],
      [[7.5,-13.5],[5.5,-14.4],[3.5,-13.5]],
      [[2.5,-6],[.5,-5.56],[-1.5,-6]],
      [[-2.5,-13.5],[-4.5,-14.4],[-6.5,-13.5]],
      [[-6.8,-5.3],[-5.65,-4],[-3.75,-3.82],[-1.45,-4],[-.5,-3.87]]
    ]
  },
  {
    name:'V5 · Twin peaks',
    spans:[[[9,-7.5],[6.2,-12.4],1],[[4,-12.4],[1.1,-7.5],-1],[[-1.1,-7.5],[-4,-12.4],1],[[-6.2,-12.4],[-9,-7.5],-1]],
    links:[
      [[6.55,4.15],[7.65,2.7],[9.35,-3.3],[9.52,-5.8]],
      [[5.1,-13.15]],
      [[0,-6.78]],
      [[-5.1,-13.15]],
      [[-9.3,-5.65],[-8.2,-4.5],[-5.5,-4.28],[-2,-4.65],[-.55,-4.4]]
    ]
  }
]

// The height at every seam matches V2 so changing the footprint preserves gate speeds.
export function buildVariants(reference:{threshold:number,retention:number}[]){
  return plans.map(({name,spans,links})=>{
    const heights=[[3.9,3.8],[3.8,3.7],[3.62,3.58],[3.58,3.54]]
    const gates=spans.map(([[x,z],[u,w],side],i)=>{
      const [y,h]=heights[i],dx=u-x,dz=w-z,len=Math.hypot(dx,dz)
      const direct=new CatmullRomCurve3([new Vector3(x,y,z),new Vector3(u,h,w)])
      const arc=new CatmullRomCurve3([0,.18,.38,.62,.82,1].map(f=>{
        const lift=Math.min(1,Math.sin(Math.PI*f)*1.14)
        const offset=side*1.48*lift/len
        return new Vector3(x+dx*f-dz*offset,y+(h-y)*f+.39*lift**3,z+dz*f+dx*offset)
      }))
      const {threshold,retention}=reference[i]
      return {direct,arc,threshold,retention,side,angle:-Math.atan2(dz,dx)}
    })
    const joins=links.map((points,i)=>{
      const a=i ? gates[i-1].direct.getPointAt(1):new Vector3(4.95,4.37,4.5)
      const b=i<4 ? gates[i].direct.getPointAt(0):new Vector3(0,3.42,-3.23)
      // Align the ends of each turn with the adjoining straight rails.
      const tangent=(j:number)=>gates[j].direct.getTangentAt(.5).setY(0).normalize()
      const start=a.clone().addScaledVector(i ? tangent(i-1) : new Vector3(1,0,0),.35)
      const end=b.clone().addScaledVector(i<4 ? tangent(i) : new Vector3(0,0,1),-.35)
      const nodes=[a,start,...points.map(([x,z])=>new Vector3(x,0,z)),end,b]
      nodes.forEach((p,j)=>p.y=a.y+(b.y-a.y)*j/(nodes.length-1))
      return new CatmullRomCurve3(nodes)
    })
    return {name,gates,joins}
  })
}
export type Variant=ReturnType<typeof buildVariants>[number]
