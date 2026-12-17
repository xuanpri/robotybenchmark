import type {Variant} from './variants'
import * as T from 'three'
import { extension,rearGates,gates,catchHeight,launch,bridge,bend,back,branches,chutes,radius,slots,type Frame } from './layout'

function grain() {
  const canvas = document.createElement('canvas')
  canvas.width = canvas.height = 512
  const ctx = canvas.getContext('2d')!
  ctx.fillStyle = '#f5c382'
  ctx.fillRect(0,0,512,512)
  for(let i=0;i<1100;i++){
    ctx.strokeStyle = i%3 ? '#70350b12' : '#fff7cf44'
    ctx.beginPath()
    const y = (i*313.71)%512
    for(let x=0;x<=512;x+=4)
      ctx.lineTo(x,y+2*Math.sin(x*.025+y*.07)+Math.sin(x*.079+i)*.55)
    ctx.stroke()
  }
  const map = new T.CanvasTexture(canvas)
  map.colorSpace = T.SRGBColorSpace
  map.wrapS = map.wrapT = T.RepeatWrapping
  return map
}

export type View = 'front' | 'top' | 'both'

export function createBoard(canvas:HTMLCanvasElement, singleWidth=1400, extended=false, variant?:Variant) {
  const renderer = new T.WebGLRenderer({canvas,antialias:true,preserveDrawingBuffer:true})
  renderer.shadowMap.enabled = true
  renderer.shadowMap.type = T.PCFSoftShadowMap
  const scene = new T.Scene()
  const front = new T.PerspectiveCamera(variant ? 36 : 32,1.4,.1,160)
  front.position.set(0,10.0,21.8)
  front.lookAt(0,2.35,0)
  const top = new T.OrthographicCamera(-8.54,8.54,6.1,-6.1,.1,60)
  top.position.set(0,22,0)
  top.up.set(0,0,-1)
  top.lookAt(0,0,0)
  if(extended){
    top.position.z=variant ? -4.95 : -3.65
    top.zoom=6.1/(variant ? 11.1 : 9.8)
    top.updateProjectionMatrix()
  }
  scene.background = new T.Color(0xe6dac6)
  scene.fog = new T.FogExp2(0xf3e6d2,.009)
  scene.add(new T.HemisphereLight(0xfff9ed,0xffdece,1.56))
  const sun = new T.DirectionalLight(0xfff6e2,2.06)
  sun.position.set(-7,15,6)
  sun.castShadow = true
  sun.shadow.mapSize.set(2048,2048)
  Object.assign(sun.shadow.camera,{left:-11,right:11,top:11,bottom:-11})
  if(extended) Object.assign(sun.shadow.camera,{left:-18,right:18,top:18,bottom:-18})
  sun.shadow.normalBias = .018
  sun.shadow.bias = -.00014
  scene.add(sun)
  const rim = new T.DirectionalLight(0xeaf5ff,1.1)
  rim.position.set(5,7,-8)
  scene.add(rim)

  const enamel = (color:number,metalness=.07)=>new T.MeshStandardMaterial({color,metalness,roughness:.31})
  const blue = enamel(0x174965), coral = enamel(0xb83621), brass = enamel(0xf9ae45,.32)
  const ivory = enamel(0xffedbc), teal = enamel(0x08796e), felt = enamel(0x289875)
  felt.roughness = .94
  const wood = new T.MeshStandardMaterial({map:grain(),roughness:.55})
  const walnut = wood.clone()
  walnut.color.set(0x99634b)
  function mesh(geometry:T.BufferGeometry,material:T.Material,x=0,y=0,z=0,parent:T.Object3D=scene) {
    const obj = new T.Mesh(geometry,material)
    obj.position.set(x,y,z)
    obj.castShadow = obj.receiveShadow = true
    parent.add(obj)
    return obj
  }
  const box = (x:number,y:number,z:number,w:number,h:number,d:number,m:T.Material,parent=scene as T.Object3D)=>
    mesh(new T.BoxGeometry(w,h,d),m,x,y,z,parent)
  const drum = (x:number,y:number,z:number,r:number,h:number,m:T.Material,parent=scene as T.Object3D)=>
    mesh(new T.CylinderGeometry(r,r,h,48),m,x,y,z,parent)
  function beam(a:T.Vector3,b:T.Vector3,r:number,m:T.Material){
    const mid = a.clone().lerp(b,.5)
    const rod = drum(mid.x,mid.y,mid.z,r,a.distanceTo(b),m)
    rod.quaternion.setFromUnitVectors(new T.Vector3(0,1,0),b.clone().sub(a).normalize())
  }
  box(0,-.82,0,220,.25,220,enamel(0xdec8aa))
  const extra=variant ? 9.9 : extended ? 7.3 : 0
  const wide=variant ? 7.2 : 0
  box(0,-.4,-extra/2,15.3+wide,.57,11.6+extra,walnut)
  box(0,-.18,-extra/2,15.36+wide,.085,11.66+extra,brass)
  box(0,-.065,-extra/2,15.28+wide,.13,11.58+extra,wood)
  box(0,0,-extra/2,14.88+wide,.026,11.17+extra,enamel(0x236157))
  for(const x of [-7.26-wide/2,7.26+wide/2]) for(const z of [-5.39-extra,5.39]) drum(x,.02,z,.11,.04,brass)

  // Sweep a rectangular cross-section along the horizontal normal of each path.
  function strip(curve:T.CatmullRomCurve3,offset:number,width:number,top:number,bottom:number,m:T.Material,from=0,to=1){
    const vertices:number[] = [], indices:number[] = [], uv:number[] = []
    const n = Math.ceil(curve.getLength()*16)
    for(let i=0;i<=n;i++){
      const t = from+(to-from)*i/n
      const p = curve.getPointAt(t), dir = curve.getTangentAt(t)
      const normal = new T.Vector3(-dir.z,0,dir.x).normalize()
      for(const [s,y] of [[-1,top],[1,top],[1,bottom],[-1,bottom]]){
        const v = p.clone().addScaledVector(normal,offset+s*width/2)
        vertices.push(v.x,v.y+y,v.z)
        uv.push(i/40,(y-top)+s*.3)
      }
      if(i<n) for(let j=0;j<4;j++){
        const a = 4*i+j, b = 4*i+(j+1)%4
        indices.push(a,b,a+4,b,b+4,a+4)
      }
    }
    const k = 4*n
    indices.push(0,2,1,0,3,2,k,k+1,k+2,k,k+2,k+3)
    const g = new T.BufferGeometry()
    g.setAttribute('position',new T.Float32BufferAttribute(vertices,3))
    g.setAttribute('uv',new T.Float32BufferAttribute(uv,2))
    g.setIndex(indices)
    const flat = g.toNonIndexed()
    flat.computeVertexNormals()
    mesh(flat,m)
  }
  function lane(curve:T.CatmullRomCurve3,m:T.Material,from=0,to=1,depth=.32){
    strip(curve,0,1.16,-.035,-depth+.06,wood)
    strip(curve,0,1.17,-depth+.059,-depth-.01,m)
    strip(curve,0,.97,0,-.04,felt)
    for(const s of [-1,1]){
      const spans=curve===bridge && s<0 ?
        [[from,.065],[.18,.39],[.495,.505],[.61,.82],[.94,to]] : [[from,to]]
      for(const [a,b] of spans){
        strip(curve,s*.535,.115,.18,-.09,m,a,b)
        strip(curve,s*.535,.12,.207,.173,ivory,a,b)
      }
    }
  }
  lane(launch,coral,0,.85)
  lane(bridge,blue,.055,1,1.68)
  for(const gate of gates){
    lane(gate.arc,coral,.29,.71,.21)
    for(const t of [.25,.75]){
      const p=gate.arc.getPointAt(t)
      beam(new T.Vector3(p.x,p.y-.99,4.45),new T.Vector3(p.x,p.y-.17,p.z),.089,brass)
    }
    const p=gate.arc.getPointAt(.5)
    box(p.x,p.y+.012,p.z,.43,.03,.95,extended && gate===gates[0]?coral:blue)
    for(const s of [-1,1]) box(p.x+s*.13,p.y+.033,p.z,.05,.016,.88,brass)
  }
  if(variant){
    for(const [index,curve] of variant.joins.entries()){
      lane(curve,blue,0,index===4 ? 1-.6/curve.getLength() : 1,.42)
      const n=Math.ceil(curve.getLength()/4)
      for(let j=0;j<n;j++){
        const p=curve.getPointAt((j+.5)/n)
        pillar(p.x,p.z,p.y-.4)
      }
    }
    for(const [i,gate] of variant.gates.entries()){
      const color=i%2 ? blue : coral
      const {direct,arc,side,angle}=gate
      for(const [curve,m,sign] of [[direct,teal,-side],[arc,color,side]] as const){
        strip(curve,0,1.16,-.035,-.26,wood)
        strip(curve,0,1.17,-.26,-.32,m)
        strip(curve,0,.98,0,-.04,felt)
        for(const s of [-1,1]){
          const inset=s===sign ? 0 : .29
          strip(curve,s*.535,.115,.18,-.09,m,inset,1-inset)
          strip(curve,s*.535,.12,.207,.173,ivory,inset,1-inset)
        }
      }
      const p=arc.getPointAt(.5),base=direct.getPointAt(.5)
      const pad=new T.Group()
      pad.position.copy(p);pad.rotation.y=angle;scene.add(pad)
      box(0,.018,0,.46,.035,.94,color,pad)
      for(const s of [-1,1]) box(s*.14,.04,0,.05,.016,.88,brass,pad)
      pillar(base.x,base.z,base.y-.3)
      beam(new T.Vector3(base.x,base.y-1,base.z),new T.Vector3(p.x,p.y-.26,p.z),.11,walnut)
    }
  } else if(extended){
    lane(extension.approach,blue,0,.97,.46)
    lane(extension.hairpin,blue,.06,.94)
    lane(extension.turn,blue,.09,1)
    lane(extension.returnLane,blue,0,.84,.42)
    for(const [i,gate] of rearGates.entries()){
      const color=i%2 ? blue : coral
      lane(gate.direct,teal,.2,.8)
      lane(gate.arc,color,.29,.71,.22)
      const p=gate.arc.getPointAt(.5)
      box(p.x,p.y+.018,p.z,.46,.035,.94,color)
      for(const s of [-1,1]) box(p.x+s*.14,p.y+.04,p.z,.05,.016,.88,brass)
      const base=gate.direct.getPointAt(.5)
      beam(new T.Vector3(base.x,base.y-1,base.z),new T.Vector3(p.x,p.y-.16,p.z),.11,walnut)
      pillar(base.x,base.z,base.y-.3)
    }
    for(const curve of Object.values(extension)){
      const p=curve.getPointAt(.5)
      pillar(p.x,p.z,p.y-.3)
    }
    pillar(5.8,-11.26,3.53)
    pillar(6.58,2.4,3.68)
  } else {
    lane(bend,blue,0,1,.46)
    lane(back,blue,0,.89,.42)
  }
  branches.forEach(c=>lane(c,coral,.21,.68))
  chutes.forEach(c=>lane(c,teal,.25))
  // Splices along the load-bearing girder also serve as distance marks.
  for(let i=0;i<=10;i++){
    const {x,y,z}=bridge.getPointAt(i/10)
    box(x,y-.835,z+.602,.109,1.69,.056,brass)
    for(const d of [.19,1.37]) mesh(new T.SphereGeometry(.05,12,8),blue,x,y-d,z+.64)
  }
  function pillar(x:number,z:number,h:number,r=.23){
    drum(x,h/2,z,r,h,wood)
    for(const [y,s] of [[.19,1.46],[h-.2,1.36]]){
      drum(x,y,z,r*s,.35,blue)
      drum(x,y+.13,z,r*s+.013,.051,brass)
      drum(x,y-.13,z,r*s+.013,.051,brass)
    }
  }
  for(const c of [launch,...(extended?[]:[bend,back]),...branches,...chutes]){
    const p = c.getPointAt(c===launch ? .08 : c===bend ? .5 : .78)
    pillar(p.x,p.z,p.y-.28)
  }
  for(const x of [-5.95,4.95]){
    const h = 4.85-.044*(x+5.95)-1.66
    const s = x<0 ? 1 : -1
    pillar(x,4.5,h,.32)
    beam(new T.Vector3(x,h-.82,4.5),new T.Vector3(x+s*1.12,h-.047*s,4.5),.115,walnut)
  }
  if(!extended) pillar(4.9,-4.55,2.93)
  // Angled rebound pad and the three splitter posts.
  function pad(x:number,y:number,z:number,angle:number,length:number){
    const group = new T.Group()
    group.position.set(x,y,z)
    group.rotation.y = angle
    scene.add(group)
    box(0,.22,0,length,.49,.19,coral,group)
    box(0,.48,0,length,.055,.22,brass,group)
    for(const s of [-1,1]) drum(s*(length/2-.09),.24,0,.086,.6,brass,group)
  }
  drum(-5.95,4.66,4.5,.59,.32,wood)
  drum(-5.95,4.83,4.5,.56,.045,felt)
  pad(-6.25,4.85,4.8,-Math.PI/4,1.23)
  for(const [x,y,z] of [[0,3.42,-3.23],[-3,2.38,-1.53],[3,2.38,-1.53]]){
    drum(x,y-.19,z,.72,.34,wood)
    drum(x,y-.015,z,.7,.045,felt)
    drum(x,y-.11,z+.76,.22,.23,wood)
    drum(x,y+.18,z+.76,.17,.48,coral)
    drum(x,y+.45,z+.76,.19,.07,brass)
  }

  const lamps:T.MeshBasicMaterial[]=[]
  for(const x of slots){
    const lamp=new T.MeshBasicMaterial({color:0x174965})
    lamps.push(lamp)
    const markerX=x*.83, markerY=3.66-.044*markerX
    box(markerX,markerY,5.2,1.37,.66,.09,lamp)
    mesh(new T.PlaneGeometry(1.1,.52),lamp,x,2.27,.83).rotation.x=-Math.PI/2+.064
    const plaque = document.createElement('canvas')
    plaque.width=256
    plaque.height=128
    const ctx=plaque.getContext('2d')!
    ctx.fillStyle='#153c52'
    ctx.fillRect(0,0,256,128)
    ctx.fillStyle='#fff1ca'
    ctx.textAlign='center'
    ctx.font='bold 88px monospace'
    ctx.fillText('S'+slots.indexOf(x),128,96)
    const map=new T.CanvasTexture(plaque)
    map.colorSpace=T.SRGBColorSpace
    mesh(new T.PlaneGeometry(1.04,.42),new T.MeshBasicMaterial({map}),x,2.276,.83).rotation.x=-Math.PI/2+.064
    mesh(new T.PlaneGeometry(1.04,.4),new T.MeshBasicMaterial({map}),markerX,markerY,5.26)
  }
  for(const z of [1.66,2.37]) beam(new T.Vector3(-6,.14,z),new T.Vector3(6,.14,z),.076,brass)
  const bin = new T.Group()
  scene.add(bin)
  bin.position.set(0,0,1.97)
  box(0,.25,0,1.65,.19,1.27,blue,bin)
  for(const s of [-1,1]){
    box(.77*s,.57,0,.13,.68,1.27,coral,bin)
    box(.77*s,.93,0,.16,.075,1.29,brass,bin)
  }
  box(0,.44,.61,1.6,.33,.12,coral,bin)
  box(0,.62,.61,1.61,.06,.14,brass,bin)
  // A telescoping carriage shows the commanded position below the span.
  const carriage=new T.Group()
  scene.add(carriage)
  carriage.position.z=1.97
  box(0,.23,0,1.66,.18,1.26,blue,carriage)
  box(0,.38,.59,1.65,.22,.12,coral,carriage)
  const lift=box(0,0,0,.45,1,.55,brass,carriage)
  const lacquer = new T.MeshPhongMaterial({shininess:58,specular:0xffffff})
  const ball = mesh(new T.SphereGeometry(radius,48,32),lacquer)
  // Moving shadows on the floor otherwise disclose the lane behind the span.
  ball.castShadow=false
  function position(frame:Frame){
    lamps.forEach((lamp,i)=>lamp.color.set(frame.result===i ? 0xffcc38 : 0x174965))
    ball.position.copy(frame.ball)
    lacquer.color.set(frame.target?0xff1608:0xecf3ff)
    bin.position.x=carriage.position.x=frame.catcher
    bin.position.y=catchHeight-.655-frame.lower
    lift.scale.y=bin.position.y
    lift.position.y=.16+bin.position.y/2
  }
  function render(frame:Frame,view:View){
    position(frame)
    const cameras = view==='both' ? [front,top] : [view==='top' ? top : front]
    const width = cameras.length===2 ? 980 : singleWidth
    const height = cameras.length===2 ? 700 : Math.round(singleWidth*5/7)
    if(canvas.width!==width*cameras.length) renderer.setSize(width*cameras.length,height,false)
    renderer.setScissorTest(true)
    cameras.forEach((camera,i)=>{
      renderer.setViewport(i*width,0,width,height)
      renderer.setScissor(i*width,0,width,height)
      renderer.render(scene,camera)
    })
  }
  return {scene,ball,bin,front,position,render}
}
