import * as T from 'three'
import {GLTFLoader} from 'three/addons/loaders/GLTFLoader.js'
import {DRACOLoader} from 'three/addons/loaders/DRACOLoader.js'
const renderer=new T.WebGLRenderer({canvas:document.querySelector('canvas'),antialias:true})

const $=id=>document.getElementById(id)
const V=(...xyz)=>new T.Vector3(...xyz)
const loader=new GLTFLoader(),draco=new DRACOLoader()
draco.setDecoderConfig({type:'js'})
draco._loadLibrary=async()=>decoder
loader.setDRACOLoader(draco)
renderer.setSize(1152,648,false)
renderer.localClippingEnabled=true
const smooth=(t,a,b)=>T.MathUtils.smoothstep(t,a,b)
const clamp=T.MathUtils.clamp
const camera=new T.PerspectiveCamera(65,16/9,.025,2500)
function light(scene,color,intensity,p,range){
 const l=new T.PointLight(color,intensity,range);l.position.set(...p);scene.add(l);return l
}
function block(parent,p,d,color,lit=false){
 const mat=lit?new T.MeshBasicMaterial({color}):new T.MeshStandardMaterial({color,roughness:.55})
 const o=new T.Mesh(new T.BoxGeometry(...d),mat);parent.add(o);o.position.set(...p);return o
}
function setup(i,g){
 const world=new T.Scene(),root=g.scene
 world.add(root);root.updateMatrixWorld(true)
 world.background=new T.Color([0xfbd8b5,0x182139,0x081328][i])
 world.add(new T.HemisphereLight([0xfff8ee,0xccdcff,0xe0f2ff][i],0x9086a0,[2.25,1.5,1.1][i]))
 const sun=new T.DirectionalLight(0xffebce,[2,1.4,.65][i]);sun.position.set(-4,8,-5);world.add(sun)
 if(i===0){
  const mixer=new T.AnimationMixer(root)
  mixer.clipAction(g.animations[0]).play()
  const train=root.getObjectByName('Object675_paintmat_0')
  return {world,end:10,cut:4.6,overview:[[-585,485,-530],[-85,-50,-20],49],
   desc:'站在沿街的站台，看电车驶过店铺。轨道在街角转弯，电车会在远端折返。',
   q:'4.6 秒时，电车是否已经绕过街角，进入另一侧的直轨？',
   credit:'Littlest Tokyo · Glen Fox · CC BY 4.0',url:'https://sketchfab.com/models/94b24a60dc1b48248de50bf087c0f042',
   sample(t){
    mixer.setTime(t);root.updateMatrixWorld(true)
    const target=new T.Box3().setFromObject(train).getCenter(V())
    const eye=V(-70,-144,-178)
    // Follow the passing tram, then hold a fixed bearing while it is hidden.
    const heading=-.44-3.1*(smooth(t,.33,2.7)-smooth(t,7.3,9.67))
    const look=eye.clone().add(V(Math.cos(heading),-.035,Math.sin(heading)))
    return {eye,look,target,answer:target.x < -300 && target.z>0,detail:'车体中心已越过弯道，进入街区左侧直轨。'}
   }}
 }
 if(i===1){
  const gate=root.getObjectByName('Gate_Global_Metal_0')
  world.attach(gate)
  const base=gate.position.y
  const pillar=root.getObjectByName('Column009_Wall_Dark_Blue_0')
  const geom=pillar.geometry.clone().applyMatrix4(pillar.matrixWorld)
  geom.center();const cover=new T.Mesh(geom,pillar.material);cover.name='Column · cover'
  cover.scale.set(2.15,1.08,1.1);cover.position.set(12.27,3.4,8.05);world.add(cover)
  for(const x of [10.18,12.02])light(world,0xff8939,10,[x,4,6.88],6)
  light(world,0x8ecfff,12,[11,3,4],7)
  light(world,0xffb065,6,[12.8,3.3,10.2],5)
  world.fog=new T.FogExp2(0x192038,.046)
  return {world,end:9,cut:5.5,overview:[[8.2,7.1,12],[11.25,3.4,6.8],59],
   desc:'铁闸匀速升起。向右走到石柱后，再回到通道中间。通行需要至少 1.8 米净空。',
   q:'5.5 秒时，铁闸下方是否已能通过？',credit:'Dungeon · Warkarma',url:'https://github.com/mrdoob/three.js/blob/dev/examples/models/gltf/dungeon_warkarma.glb',
   sample(t){
    const lift=clamp(t*.39,0,2.55)
    gate.position.y=base+lift
    const side=smooth(t,1.2,3.4)-smooth(t,6.2,8.5)
    const eye=V(11.1+2*side,3.06+.035*Math.sin(9*t)*Math.sin(side*Math.PI),9.6)
    const target=V(11.09,1.48+lift+.15,5.84)
    return {eye,look:V(11.15+1.05*side,3.1,5.84),target,answer:lift>=1.8,detail:'闸底净空约 '+lift.toFixed(2)+' 米。'}
   }}
 }
 const plane=new T.Plane(V(0,-1,0),.6)
 root.traverse(o=>{if(o.isMesh){o.material.clippingPlanes=[plane];o.material.side=T.DoubleSide}})
 const cargo=new T.Group();world.add(cargo)
 block(cargo,[0,0,0],[2.1,1.65,2.1],0xc65a19)
 for(const x of [-.91,.91]){
  block(cargo,[x,0,0],[.17,1.78,2.23],0x293644)
  block(cargo,[x,0,1.13],[.075,1.34,.04],0xffd988,true)
 }
 for(const y of [-.72,.72])block(cargo,[0,y,0],[2.22,.15,2.2],0x323c48)
 block(cargo,[0,0,1.07],[1.24,.6,.06],0x352c2b)
 for(const x of [-.3,0,.3])block(cargo,[x,0,1.11],[.13,.36,.04],0xffae45,true)
 cargo.children.forEach(o=>o.name='Cargo')
 const hatch=new T.Group();world.add(hatch)
 block(hatch,[0,0,0],[7.6,6.5,.36],0x23384b)
 for(const x of [-1.63,1.63]){
  block(hatch,[x,0,.22],[3.08,5.8,.12],0x667e8e)
  for(const y of [-2.3,-1.9,1.9,2.3])block(hatch,[x,y,.32],[2.5,.12,.08],0x293948)
  block(hatch,[x,0,.32],[2.5,.17,.06],0xff6744,true)
 }
 hatch.children.forEach(o=>{o.name='Bulkhead';o.material.clippingPlanes=[plane]})
 const bay=-17
 for(const x of [18.35,21.9])block(world,[x,-2.91,bay],[.14,.1,4],0x28f5ca,true)
 for(const z of [bay-2,bay+2])block(world,[20.12,-2.91,z],[3.65,.1,.14],0x28f5ca,true)
 for(const z of [-2,-11,-18])light(world,0x83ddff,16,[20,1,z],9)
 return {world,end:9,cut:6,overview:[[27,12,-11],[20.12,-2,-11],65],plane,
  desc:'橙色运输舱沿中线驶向青色泊位。隔离门落下后，运输舱继续前进。全知相机从顶部剖视走廊。',
  q:'6 秒时，运输舱中心是否已越过泊位远端？',credit:'Space Ship Hallway · yeeyeeman · CC BY 4.0',url:'https://sketchfab.com/3d-models/space-ship-hallway-e97dce00ae5549a8a3795e06bc2cfc96',
  sample(t){
   cargo.position.set(20.12,-1.99,-5.4-1.9*t)
   hatch.position.set(20.12,6.9*(1-smooth(t,1.4,3)+smooth(t,6.6,8.1))+.15,-3)
   const target=cargo.position.clone()
   return {eye:V(20.12,-1.32,1.6),look:V(20.12,-1.6,-10),target,answer:target.z<bay-2,detail:'运输舱中心在泊位内，距远端还有 '+(target.z-bay+2).toFixed(1)+' 米。'}
  }}
}
const cache=[],seek=$('seek')
let env,t=0,wide=false,playing=false,last=0,request=0
const buttons=(id,n)=>[...$(id).children].forEach((b,i)=>b.setAttribute('aria-pressed',i===n))
function paint(){
 const {eye,look}=env.sample(t)
 const [pos,aim,fov]=env.overview
 if(env.plane)env.plane.constant=wide?.6:30
 camera.position.copy(wide?V(...pos):eye)
 camera.up.set(...(wide&&env.plane?[-1,0,0]:[0,1,0]))
 camera.lookAt(wide?V(...aim):look)
 camera.fov=wide?fov:75;camera.updateProjectionMatrix()
 camera.updateMatrixWorld()
 renderer.render(env.world,camera)
 const marker=$('marker')
 marker.hidden=!wide
 if(wide){
  const projected=eye.clone().project(camera)
  const ahead=look.clone().sub(eye).normalize().add(eye).project(camera)
  marker.style.left=(projected.x+1)*50+'%'
  marker.style.top=(1-projected.y)*50+'%'
  marker.style.transform='translate(-50%,-50%) rotate('+Math.atan2(projected.y-ahead.y,(ahead.x-projected.x)*16/9)+'rad)'
 }
 seek.value=t
 document.querySelector('time').textContent=t.toFixed(2)+' s  /  '+env.end+'.00 s'
 buttons('views',+wide)
}
function pause(){playing=false;$('play').textContent='播放';cancelAnimationFrame(request)}
function tick(now){
 if(!playing)return
 const prev=t;t=Math.min(env.end,t+(now-last)/1000);last=now
 if(prev<env.cut && t>=env.cut){t=env.cut;pause()}
 if(t>=env.end)pause()
 paint();if(playing)request=requestAnimationFrame(tick)
}
function go(time){pause();t=time;paint()}
async function select(i){
 pause();$('busy').hidden=false;buttons('tabs',i)
 document.querySelectorAll('button,input').forEach(el=>el.disabled=true)
 try{
  if(!cache[i]){
   const g=await loader.parseAsync(Uint8Array.from(atob(models[i]),c=>c.charCodeAt(0)).buffer,'')
   cache[i]=setup(i,g)
  }
  env=cache[i];seek.max=env.end
  $('desc').textContent=env.desc;$('q').textContent=env.q;$('status').textContent=''
  $('info').innerHTML='全知视角中的青色箭头表示第一人称相机位置与朝向。　'+'<a href="'+env.url+'">'+env.credit+'</a>　 ·　Three.js WebGL'
  go(0);$('busy').hidden=true
 }catch(e){$('busy').textContent='加载失败：'+e.message;throw e}
 finally{document.querySelectorAll('button,input').forEach(el=>el.disabled=false)}
}
Array.from($('tabs').children,(el,i)=>el.onclick=()=>select(i))
Array.from($('views').children,(el,i)=>el.onclick=()=>{wide=!!i;paint()})
$('play').onclick=()=>{
 if(playing)return pause()
 if(t>=env.end)t=0
 playing=true;last=performance.now();$('play').textContent='暂停';request=requestAnimationFrame(tick)
}
$('reset').onclick=()=>{$('status').textContent='';go(0)}
$('jump').onclick=()=>go(env.cut)
$('reveal').onclick=()=>{
 go(env.cut);const s=env.sample(t)
 $('status').textContent=(s.answer?'是。':'否。')+s.detail
}
seek.oninput=()=>go(+seek.value)
window.inspectScene=(time,global)=>{
 wide=global;go(time)
 const {eye,target,answer}=env.sample(t)
 env.world.updateMatrixWorld(true)
 const dir=target.clone().sub(eye)
 const ray=new T.Raycaster(eye,dir.clone().normalize(),.02,dir.length())
 const hit=ray.intersectObject(env.world).find(h=>!h.object.material.transparent)
 return {time,answer,eye:eye.toArray(),target:target.toArray(),hit:hit?.object.name||hit?.object.type,distance:hit?.distance,range:dir.length(),ndc:target.project(camera).toArray()}
}
select(0)
