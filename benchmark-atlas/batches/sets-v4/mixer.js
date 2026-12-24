import {box,cyl,oval,bar} from '../../assets/kit'
import {branch,lag,mixture,pulse,spout} from './tracer'
import {follow} from './interaction'

// Yellow and cyan indicator dyes shift through green at 1:1. The valve
// spindle and the glass plumbing stay put when the liquid is masked.
export function mixer(scene,targets,props){
 const materials=[]
 function liquid(mesh){
  mesh.material=mesh.material.clone()
  materials.push(mesh.material)
  return mesh
 }
 function tint(mesh,sample){
  mesh.visible=sample.volume>.001
  mesh.material.color.setHSL((190-156*sample.amber)/360,.84,.43)
 }
 const paths=[branch(0),branch(1)]
 const inlets=targets.map((group,i)=>{
  const z=paths[i][0][2],dye=i?'#12adcd':'#ffac0b'
  const beads=Array.from({length:9},()=>oval(group,dye,0,0,0,.154,.154,.154))
  const gauge=cyl(group,dye,1.07,1,z,.134,1)
  cyl(scene,'glass',1.07,1.38,z,.16,.74)
  cyl(scene,'steel',1.07,1.77,z,.17,.045)
  const valve=box(scene,dye,1.55,1.24,z,.33,.065,.067)
  const control=i?2.17:1.05
  cyl(scene,'steel',control,.84,.51,.125,.065)
  const key=cyl(scene,dye,control,.90,.51,.10,.075)
  liquid(props[i].children[1])
  return {beads,gauge,valve,key}
 })
 const [x,,z]=spout
 const chamber=liquid(cyl(targets[0],'lake',1.98,1.58,-1.64,.19,.34))
 const neck=liquid(bar(targets[0],'lake',[1.98,1.60,-1.64],[x,1.60,-1.64],.112))
 const outlet=liquid(bar(targets[1],'lake',[x,1.60,-1.64],[x,1.60,z],.112))
 const stream=liquid(cyl(targets[1],'lake',x,1.135,z,.048,.205))
 function sync({p,t,state,stroke}){
  for(const [i,{beads,gauge,valve,key}] of inlets.entries()){
   const {u,radius}=pulse(p,i,t)
   beads.forEach((bead,j)=>{
    const at=u+radius*(j-4)/4
    bead.visible=at>=0&&at<=1
    bead.position.fromArray(follow(paths[i],at))
   })
   const h=.075+.61*mixture(p,state.route,t+lag).amounts[i]
   gauge.position.y=1.04+h/2;gauge.scale.y=h
   key.position.y=state.route===i?.858:.90
   valve.rotation.y=state.route===i?Math.PI/2:0
   const fill=props[i].children[1],pour=stroke?.i===i&&stroke.a==='act'&&stroke.f>.75
   const sample=state.sample??mixture(p,state.route,t)
   tint(fill,sample)
   fill.visible=fill.visible&&state.route===i&&(!!state.sample||pour)
   fill.scale.y=Math.min(1,sample.volume)*(pour?(stroke.f-.75)*4:1)
   fill.position.y=.018+.09*fill.scale.y
  }
  tint(chamber,mixture(p,state.route,t+lag))
  tint(neck,mixture(p,state.route,t+.53))
  tint(outlet,mixture(p,state.route,t+.25))
  tint(stream,mixture(p,state.route,t))
  stream.visible=stream.visible&&stroke?.a==='act'&&stroke.f>=.75&&stroke.f<1
 }
 return {sync,dispose:()=>materials.forEach(m=>m.dispose())}
}
