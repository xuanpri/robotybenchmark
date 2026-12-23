import {T,group,box,bar,plate,robot,lighting,bake} from '../assets/kit'
import {walls} from '../../MultiRobotStealthArena/src/discrete/blind/environment'
import {lens,rays,v} from './gate-camera'
export function patrolLab(renderer,mirror=false){
  const scene=new T.Scene();lighting(scene)
  const g=group(scene),worldX=x=>(mirror?-1:1)*(x-4.5)*1.6,worldZ=z=>(z-2.5)*1.6
  const solid=[],stone=group(g)
  for(let x=0;x<10;x++)for(let z=0;z<6;z++){
    const wall=walls.some(p=>p[0]===x&&p[1]===z)
    box(stone,wall?'iron':'concrete',worldX(x),-.12,worldZ(z),1.59,.22,1.59)
    if(wall){const m=box(stone,'teal',worldX(x),.79,worldZ(z),1.6,1.58,1.6);solid.push(m)
      box(stone,'steel',worldX(x),1.62,worldZ(z),1.58,.09,1.58)
    }else{
      for(const d of [-.65,.65])box(stone,'brass',worldX(x),.007,worldZ(z)+d,1.48,.01,.035)
    }
  }
  const doorX=worldX(4.5),doorZ=worldZ(3)
  const door=box(stone,'steel',doorX,1.03,doorZ,.20,2.06,1.75,.04);solid.push(door)
  for(const dz of [-.69,.69])box(stone,'teal',doorX,1.18,doorZ+dz,.32,2.36,.17)
  box(stone,'orange',doorX,2.25,doorZ,.33,.17,1.68)
  for(let j=0;j<6;j++)bar(stone,'iron',[doorX-.122,1.38+j*.08,doorZ-.46],[doorX-.122,1.38+j*.08,doorZ+.46],.019)
  plate(stone,'AIRLOCK','TRANSFER  /  04',doorX+(mirror?.122:-.122),1.08,doorZ,1.03,mirror?Math.PI/2:-Math.PI/2)
  const agent=robot(g,0,0,.78),guard=robot(g,0,0,1)
  box(guard,'orange',0,1.25,.08,.34,.11,.35,.04)
  box(guard,'orange',0,.77,.33,.2,.12,.23,.025)
  const full=lens(v(worldX(5)+1.1,7,worldZ(2.5)+2),v(worldX(5),0,worldZ(2.5)),49)
  const debug=lens(v(6,12,14),v(0,0,0),44)
  let partial=full
  // Keep individual colliders for audit after the static display mesh is batched.
  stone.updateWorldMatrix(true,true)
  const blockers=solid.map(m=>{const copy=m.clone();copy.matrixWorld.copy(m.matrixWorld);return copy})
  bake(stone)
  function set(state){
    const [x,z]=state.player,[rx,rz]=state.robot.pos
    agent.position.set(worldX(x),0,worldZ(z));guard.position.set(worldX(rx),0,worldZ(rz))
    guard.rotation.y=state.robot.heading==='S'?0:Math.PI
    partial=x===1?full:lens(v(worldX(x),1.38,worldZ(z)),v(doorX,1.15,doorZ),54)
    scene.updateMatrixWorld(true)
  }
  function probes(cam){
    const pts=[[0,.8,0],[0,1,.23],[-.25,1,0],[.25,1,0],[0,.26,0]].map(p=>guard.localToWorld(v(...p)))
    return rays(cam,pts,blockers)
  }
  return {set,draw(mode){renderer.render(scene,{full,limited:partial,debug}[mode])},diagnostics(){return {full:probes(full),limited:probes(partial)}}}
}
