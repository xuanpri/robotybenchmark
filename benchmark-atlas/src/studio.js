import {T,group,box,bar,oval,cyl,mat,plate,bench,robot,lighting,bake} from '../assets/kit'
import {oven,conveyor,dock} from '../assets/sets'
import {furnishStation} from '../assets/stations'
import {otherSets} from '../assets/annex'
import {catalog} from './tasks'
import {gpu,lens,v} from './gate-camera'
const sets={oven,conveyor,dock,...otherSets}
const alcoveNames={oven:['PASS','PLATING COUNTER'],conveyor:['DISPATCH','DIVERTER CONTROL'],dock:['HARBOUR','GANGWAY ACCESS'],train:['TRANSFER','PLATFORM ACCESS'],rotary:['PRESS','TOOL STATION'],green:['PUMP ROOM','FLOW CONTROL'],wheel:['TICKETS','BOARDING ACCESS'],clean:['SERVICE','CART STAGING'],fire:['EGRESS','REFUGE LOBBY'],ball:['RECEIVER','CATCH CONTROL']}
export function studio(id,level,renderer=gpu(1280,800),world=null){
 const scene=new T.Scene();lighting(scene)
 const terrain=group(scene),moving=group(scene),ground=group(scene),stage=group(terrain)
 box(ground,'#c9d4c8',0,-.69,0,200,.2,200)
 const mechanisms=group(moving)
 const update=sets[id](stage,mechanisms,level,world)
 const station=group(terrain,-4.52,0,1.0);station.rotation.y=Math.PI/2
 // A staffed side station serves as the blind decision bay. The opaque partition
 // is physically between the controls and the target; it remains in every view.
 const h=id==='dock'?1.10:0
 station.position.y=h
 if(h)box(station,'wood',0,-.11,.45,3.0,.2,1.97)
 box(station,'teal',0,1.42,0,3.66,2.84,.19,.055)
 box(station,'wood',0,.23,-.12,3.62,.39,.10)
 for(const x of [-1.73,1.73])box(station,'brass',x,1.42,0,.073,2.88,.24)
 for(let i=0;i<9;i++)box(station,['oven','dock','clean','wheel'].includes(id)?'oak':'lake',-1.53+i*.38,1.42,.11,.045,2.66,.025)
 const back=group(station);back.rotation.y=Math.PI
 plate(back,...alcoveNames[id],0,1.93,.126,2.32)
 bench(back,0,.46,2.72,'oak',.87)
 furnishStation(back,id)
 const avatar=robot(moving,-2.6,2.11,.95);avatar.rotation.y=.55
 if(id==='dock'){avatar.position.set(2.75,1.085,1.71)}
 bake(terrain);bake(ground)
 const camera=new T.OrthographicCamera(-8.15,8.15,5.09,-5.09,.02,120)
 camera.position.fromArray(id==='dock'?[9,8.5,12]:id==='wheel'?[8,6.8,14]:[8.6,7.4,13.6])
 camera.lookAt(0,id==='wheel'?2.15:1.05,-.12)
 const overhead=lens(v(.02,17,3.8),v(0,0,0),47)
 const shield=lens(v(-6.28,1.88+h,1.51),v(-4.55,1.42+h,1.03),61)
 const x0=avatar.position.clone(),stationPose=v(-5.44,h,1.0)
 function draw(s,t,mode,cutoff,choice=null){
  const progress=choice?Math.min(1,Math.max(0,(t-choice.start)/choice.duration)):0
  const visible=t<cutoff
  avatar.position.copy(visible?x0:stationPose)
  if(progress>0){
    const k=choice.branch,goals={oven:[-.75,.0,.73],conveyor:[2.42,0,1.45],train:[1.06,.57,1.27],
      dock:[.60,1.12,.46],rotary:[k?2.15:-1.18,0,1.53],green:[k?2.02:.24,0,2.77],wheel:[-.10,0,1.77],
      clean:[1.67,0,k?1.64:-.03],ball:[3.86,0,k?1.55:-1.55]}
    if(id==='fire'){
      const path=world.fire.travel(choice.start,k).path,grid=world.fire.layout
      const [x,z]=path[Math.min(path.length-1,Math.round(progress*(path.length-1)))]
      avatar.position.set((x-(grid[0].length-1)/2)*10.5/grid[0].length,.12,(z-(grid.length-1)/2)*6.35/grid.length)
    }else avatar.position.lerp(v(...goals[id]),progress)
  }
  update({...s,engaged:progress>0,progress,choice:choice?.branch??0},t)
  const cam=mode==='debug'?overhead:mode==='limited'&&!visible?shield:camera
  cam.updateMatrixWorld();renderer.render(scene,cam)
 }
 const mask=new T.MeshBasicMaterial({color:0xff00ff})
 const originals=new Map()
 mechanisms.traverse(o=>{if(o.isMesh)originals.set(o,o.material)})
 const targetMeshes=[]
 mechanisms.traverse(o=>{if(o.userData.evidence){const set=new Set();o.traverse(child=>{if(child.isMesh)set.add(child)});targetMeshes.push(set)}})
 function mark(on){for(const [o,m] of originals)o.material=(on===true||Number.isInteger(on)&&targetMeshes[on]?.has(o))?mask:m}
 return {draw,renderer,mark,targetCount:targetMeshes.length,dispose(){scene.traverse(o=>{if(o.isMesh&&o.geometry&&!o.geometry.userData.shared)o.geometry.dispose()});renderer.dispose();renderer.forceContextLoss()}}
}
