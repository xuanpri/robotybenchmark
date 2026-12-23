import {OrbitControls} from 'three/addons/controls/OrbitControls.js'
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
  return {world,end:9,cut:1.55,times:[3.6,4.58,6.15],speed:1,overview:[[-585,485,-530],[-85,-50,-20],49],
   desc:'观察电车经过站台时的速度，预测它绕过店铺后的位置。车辆到达远端后会原路折返。',
   title:'车体中心 · 轨道俯视图',unit:'格',scale:1/55,decay:1.4,
   credit:'Littlest Tokyo · Glen Fox · CC BY 4.0',url:'https://sketchfab.com/models/94b24a60dc1b48248de50bf087c0f042',
   sample(t){
    t*=[1,.95,1.07][variant];mixer.setTime(t);root.updateMatrixWorld(true)
    const target=new T.Box3().setFromObject(train).getCenter(V())
    const eye=V(-70+130*(smooth(t,1.7,3.3)-smooth(t,6.65,8.25)),-144,-181)
    // Follow the passing tram, then hold a fixed bearing while it is hidden.
    const heading=-.44-3.1*(smooth(t,.33,2.7)-smooth(t,7.3,9.67))
    const look=eye.clone().add(V(Math.cos(heading),-.035,Math.sin(heading)))
    return {eye,look,target,point:[target.x/55,-target.z/55]}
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
  gate.position.y=base+3.2
  const pivot=V(11.09,3.25,6.48)
  const bob=new T.Mesh(new T.SphereGeometry(.155,32,24),new T.MeshStandardMaterial({color:0xff9a36,emissive:0xb13b06,roughness:.32}))
  const cord=new T.Mesh(new T.CylinderGeometry(.028,.028,1,12),new T.MeshStandardMaterial({color:0xcdab73}))
  world.add(bob,cord)
  block(world,[11.09,3.25,6.22],[.16,.16,.55],0x947444)
  light(world,0xffbd58,2,[11,3.25,7.2],3)
  return {world,end:4,cut:1.28,times:[2.1,2.72,3.29],speed:.53,overview:[[9.15,5.9,11.8],[11.1,3.2,6.7],52],
   desc:'观察铁闸前的金色摆锤。你将走到石柱后，预测摆球中心接下来三次的位置。图中圆心是固定轴，摆长 50 厘米。',
   title:'摆球中心 · 正视图',unit:'厘米',decay:18,
   credit:'Dungeon · Warkarma / Control Suite · Pendulum',url:'https://github.com/google-deepmind/dm_control/tree/main/dm_control/suite',
   sample(t){
    const track=pend[variant],k=t*50,j=Math.floor(k)
    const q=V(...track[j]).lerp(V(...track[Math.min(j+1,200)]),k-j)
    const disp=V(q.x,q.z-.6,0).normalize()
    const target=pivot.clone().addScaledVector(disp,1.18)
    bob.position.copy(target)
    cord.position.lerpVectors(pivot,target,.5);cord.scale.y=1.18
    cord.quaternion.setFromUnitVectors(V(0,1,0),disp)
    const side=smooth(t,1.28,1.95)-smooth(t,3.37,4)
    const eye=V(11.1+2*side,3.06+.03*Math.sin(18*t)*Math.sin(side*Math.PI),9.6)
    return {eye,look:V(11.09+.65*side,3.06,6.48),target,point:[disp.x*50,disp.y*50]}
   }}
 }
 const plane=new T.Plane(V(0,-1,0),.6)
 root.traverse(o=>{if(o.isMesh){o.material.clippingPlanes=[plane];o.material.side=T.DoubleSide}})
 const colors=[0x7755b4,0x327be4,0x45ae77,0xffcf4a,0xf69732,0xf13332]
 const cubes=colors.map((c,i)=>{
  const o=block(world,[0,0,0],[.56,.56,.56],c)
  o.name='crate'+i
  const edges=new T.LineSegments(new T.EdgesGeometry(o.geometry),new T.LineBasicMaterial({color:0x344255}))
  o.add(edges);return o
 })
 const deck=-2.62
 block(world,[20.12,deck-.12,-5.95],[6.5,.24,3.7],0x405065)
 block(world,[20.12,deck+.035,-5.95],[2.1,.07,.7],0xc8ae7b)
 for(const z of [-7.7,-4.2])block(world,[20.12,deck,z],[6.4,.03,.06],0x39efd7,true)
 const hatch=new T.Group();world.add(hatch)
 block(hatch,[0,0,0],[7.6,6.5,.36],0x23384b)
 for(const x of [-1.63,1.63]){
  block(hatch,[x,0,.22],[3.08,5.8,.12],0x667e8e)
  for(const y of [-2.3,-1.9,1.9,2.3])block(hatch,[x,y,.32],[2.5,.12,.08],0x293948)
  block(hatch,[x,0,.32],[2.5,.17,.06],0xff6744,true)
 }
 hatch.children.forEach(o=>{o.name='Bulkhead';o.material.clippingPlanes=[plane]})
 for(const z of [-2,-7,-16])light(world,0xa3ddff,16,[20,1,z],9)
 light(world,0xffc892,7,[20,-.3,-4.35],6)
 return {world,end:.50,cut:.075,times:[.16,.235,.36],speed:.065,overview:[[22.5,.95,-3.63],[20.3,-1.93,-5.95],60],
  desc:'货站中的红色顶箱受冲击后滑动、碰撞。隔离门将关闭，预测红箱中心的横向位置与高度。每箱边长 4 厘米，横坐标以初始堆心为零。',
  title:'顶箱中心 · 货台正视图',unit:'厘米',decay:3.4,
  credit:'Space Ship Hallway · yeeyeeman / Ravens · Stack Block Pyramid',url:'https://sketchfab.com/3d-models/space-ship-hallway-e97dce00ae5549a8a3795e06bc2cfc96',
  sample(t){
   const track=piles[variant],k=t*240,j=Math.floor(k)
   const rot=new T.Quaternion().setFromAxisAngle(V(1,0,0),-Math.PI/2)
   cubes.forEach((o,i)=>{
    const [p,q]=track[j][i],[p2,q2]=track[Math.min(j+1,120)][i]
    const v=V(...p).lerp(V(...p2),k-j)
    o.position.set(20.12+14*(v.x-.5),deck+14*v.z,-5.95-14*v.y)
    o.quaternion.set(...q).slerp(new T.Quaternion(...q2),k-j).premultiply(rot)
   })
   hatch.position.set(20.12,6.9*(1-smooth(t,.075,.15)+smooth(t,.375,.455))+.15,-3)
   const target=cubes[5].position.clone()
   return {eye:V(20.12,-.97,-.48),look:V(20.12,-1.7,-5.95),target,point:[(target.x-20.12)*100/14,(target.y-deck)*100/14]}
  }}
}
const controls=new OrbitControls(camera,$('world'))
controls.enabled=false
const paper=$('map'),c=paper.getContext('2d'),seek=$('seek')
const cache=[]
let idx=0,variant=0,env,wide=false,t=0,selected=0,answers=[],truth=[],done=false,playing=false,raf,last,rail=[],anchor,observed=false
const distance=(a,b)=>Math.hypot(a[0]-b[0],a[1]-b[1])
const project=([x,y])=>[[500+x*63,374-y*63],[400+4.8*x,300-4.8*y],[361+18*x,487-18*y]][idx]
const invert=([x,y])=>[[(x-500)/63,(374-y)/63],[(x-400)/4.8,(300-y)/4.8],[(x-361)/18,(487-y)/18]][idx]
const dot=(x,y,r,color)=>{c.fillStyle=color;c.beginPath();c.arc(x,y,r,0,Math.PI*2);c.fill()}
function path(points,color,width){
 c.strokeStyle=color;c.lineWidth=width;c.beginPath()
 points.forEach(([x,y],i)=>i?c.lineTo(x,y):c.moveTo(x,y));c.stroke()
}
function label(msg,x,y,color='#95adbf'){c.fillStyle=color;c.font='23px Forecast,system-ui';c.fillText(msg,x,y)}
function plot(){
 c.clearRect(0,0,800,600)
 for(let a=0;a<800;a+=40)path([[a,0],[a,600]],'#1b2c39',1)
 for(let a=0;a<600;a+=40)path([[0,a],[800,a]],'#1b2c39',1)
 if(idx===0){
  path(rail.map(project),'#576d81',23);path(rail.map(project),'#132232',12)
  label('站台端',610,50);label('折返端',76,568);label('街区',383,299)
  path([[600,536],[663,536]],'#a6bfd5',3);label('1 格',679,544)
 }else if(idx===1){
  c.strokeStyle='#61788b';c.lineWidth=3;c.beginPath();c.arc(400,300,240,0,Math.PI*2);c.stroke()
  path([[120,300],[680,300]],'#556879',2);path([[400,60],[400,540]],'#556879',2)
  dot(400,300,9,'#d8c5a1');label('固定轴',415,284);label('最低点',365,579)
 }else{
  for(let x=-15;x<=20;x+=5){const [X,Y]=project([x,0]);path([[X,Y],[X,65]],'#3c5364',1);label(x+'',X-9,Y+38)}
  for(let y=0;y<=20;y+=5){const [X,Y]=project([-15,y]);path([[X,Y],[730,Y]],'#3c5364',1);label(y+'',X-44,Y+8)}
  label('高度 / cm',32,54);label('横移 / cm',608,565)
  for(const [x,y] of [[-5,2.5],[0,2.5],[5,2.5],[-2.5,6.5],[2.5,6.5],[0,10.5]]){
   const [X,Y]=project([x,y]);c.strokeStyle='#61788b';c.lineWidth=2;c.strokeRect(X-36,Y-36,72,72)
  }
 }
 const marks=answers.map(project)
 if(marks.length>1)path(marks,'#db9e50',3)
 marks.forEach(([x,y],i)=>{dot(x,y,i===selected?16:11,'#ffb95b');label(String(i+1),x+12,y-15,'#ffd9a8')})
 if(done){
  const pts=truth.map(project)
  path(pts,'#62e0c5',4)
  pts.forEach(([x,y],i)=>{path([marks[i],[x,y]],'#dc8d80',3);dot(x,y,10,'#69eac9');label(String(i+1),x-21,y+29,'#69eac9')})
 }
 if(!done||wide||t<=env.cut){
  const [x,y]=project(env.sample(t).point)
  dot(x,y,7,'#ffffff')
 }
 Array.from($('times').children,(b,i)=>{b.classList.toggle('active',selected===i);b.textContent=(answers[i]?'✓ ':'')+env.times[i].toFixed(3)+' s'})
 $('submit').disabled=done||!observed||answers.filter(Boolean).length<3
}
function paint(){
 const {eye,look}=env.sample(t)
 if(env.plane)env.plane.constant=wide?.6:30
 if(!wide){camera.position.copy(eye);camera.lookAt(look)}
 camera.fov=wide?env.overview[2]:68;camera.updateProjectionMatrix()
 renderer.render(env.world,camera)
 seek.value=t
 if(t>=env.cut)observed=true
 document.querySelector('time').textContent=t.toFixed(3)+' / '+(+seek.max).toFixed(3)+' s'
 plot()
}
controls.addEventListener('change',()=>{if(wide&&env)renderer.render(env.world,camera)})
function view(global){
 wide=global;controls.enabled=wide
 if(wide){
  const [p,a]=env.overview
  camera.position.fromArray(p);controls.target.fromArray(a);controls.update()
 }
 $('view').textContent=wide?'第一人称':'全知视角'
 paint()
}
function stop(){cancelAnimationFrame(raf);playing=false;$('play').textContent=done?'播放回放':'播放观察'}
function tick(now){
 t=Math.min(+seek.max,t+(now-last)*env.speed/1000);last=now;paint()
 if(t>=+seek.max)stop();else raf=requestAnimationFrame(tick)
}
$('play').onclick=()=>{
 if(playing)return stop()
 if(t>=+seek.max)t=0
 playing=true;$('play').textContent='暂停';last=performance.now();raf=requestAnimationFrame(tick)
}
$('reset').onclick=()=>{stop();t=0;paint()}
$('view').onclick=()=>view(!wide)
seek.oninput=()=>{stop();t=+seek.value;paint()}
paper.onclick=e=>{
 if(done)return
 const rect=paper.getBoundingClientRect()
 const xy=invert([(e.clientX-rect.left)*800/rect.width,(e.clientY-rect.top)*600/rect.height])
 if(idx===0)answers[selected]=rail.reduce((a,b)=>distance(a,xy)<distance(b,xy)?a:b)
 if(idx===1){const r=Math.max(.0001,Math.hypot(...xy));if(r<1)return;answers[selected]=xy.map(v=>v*50/r)}
 if(idx===2)answers[selected]=[clamp(xy[0],-15,20),clamp(xy[1],0,20)]
 const next=[0,1,2].find(i=>!answers[i]);if(next!==undefined)selected=next
 plot()
}
// Deterministic quadrature over the legal plotting surface.
function chance(){
 let total=0,count=0
 const add=pt=>{total+=grade([pt,pt,pt]).score;count++}
 if(idx===0){
  for(let i=1;i<rail.length;i++){
   const length=distance(rail[i],rail[i-1])
   total+=length*grade([rail[i],rail[i],rail[i]]).score;count+=length
  }
 }else if(idx===1){
  for(let k=0;k<720;k++)add([50*Math.cos(k*Math.PI/360),50*Math.sin(k*Math.PI/360)])
 }else{
  for(let x=-14.75;x<20;x+=.5)for(let y=.25;y<20;y+=.5)add([x,y])
 }
 return total/count
}
function grade(points){
 const errors=truth.map((q,i)=>distance(q,points[i]))
 return {errors,mean:errors.reduce((a,b)=>a+b)/3,score:errors.reduce((s,d)=>s+100*Math.exp(-d/env.decay)/3,0)}
}
$('submit').onclick=()=>{
 stop();done=true;seek.max=env.end;$('view').disabled=false
 const g=grade(answers),base=grade([anchor,anchor,anchor])
 $('score').textContent=g.score.toFixed(1)+' / 100'
 $('report').textContent='各点误差 '+g.errors.map(x=>x.toFixed(2)).join(' / ')+' '+env.unit+'。平均 '+g.mean.toFixed(2)+'，静止基线 '+base.mean.toFixed(2)+' '+env.unit+'。静止预测 '+base.score.toFixed(1)+' 分，均匀随机参考 '+chance().toFixed(1)+' 分。'
 $('help').textContent='橙色为预测，青色为真值。选择时刻回看，拖动全知画面旋转相机。'
 $('submit').textContent='已评分'
 selected=0;t=env.times[0];view(true);stop()
}
async function start(n){
 stop();$('busy').hidden=false
 document.querySelectorAll('button,select,input').forEach(b=>b.disabled=true)
 idx=n;variant=$('variant').selectedIndex
 if(!cache[n]){
  const g=await loader.parseAsync(Uint8Array.from(atob(models[n]),c=>c.charCodeAt(0)).buffer,'')
  cache[n]=setup(n,g)
 }
 env=cache[n];done=false;observed=false;answers=[];selected=0;t=0
 if(idx===0&&!rail.length){
  const v=variant;variant=0
  rail=Array.from({length:151},(_,i)=>env.sample(i/30).point);variant=v
 }
 truth=env.times.map(time=>env.sample(time).point)
 anchor=env.sample(env.cut).point
 $('desc').textContent=env.desc;$('title').textContent=env.title
 $('hint').textContent='白点同步标出观察期的位置。播放到截点后提交。每点按距离连续计分，误差达到 '+env.decay+' '+env.unit+' 时该点得分约为满分的 37%。'
 $('help').textContent='依次在图上点出三个时刻的目标中心。可点选时间修改。'
 $('credit').innerHTML='<a href="'+env.url+'">'+env.credit+'</a>　 ·　Three.js　 /　模拟时间以秒计'
 $('report').textContent=$('score').textContent='';$('submit').textContent='提交预测'
 $('times').replaceChildren()
 env.times.forEach((at,i)=>{
  const b=document.createElement('button');b.onclick=()=>{selected=i;if(done){stop();t=at;paint()}else plot()};$('times').append(b)
 })
 document.querySelectorAll('button,select,input').forEach(b=>b.disabled=false)
 Array.from($('tabs').children,(b,i)=>b.classList.toggle('active',i===idx))
 $('view').disabled=true;seek.max=env.cut;stop();view(false);$('busy').hidden=true
}
function load(n){start(n).catch(e=>{$('busy').textContent=e.message;console.error(e)})}
Array.from($('tabs').children,(b,n)=>b.onclick=()=>load(n))
$('variant').onchange=()=>load(idx)
document.fonts.load('15px Forecast').then(()=>load(0),()=>load(0))
if(location.hash==='#verify')window.audit=()=>{
 const points=env.times.map(time=>{
  const {eye,target,look}=env.sample(time)
  env.world.updateMatrixWorld(true)
  const d=target.clone().sub(eye)
  const ray=new T.Raycaster(eye,d.clone().normalize(),.01,d.length())
  const hit=ray.intersectObject(env.world).find(h=>!h.object.material.transparent&&!h.object.isLineSegments)
  const cam=new T.PerspectiveCamera(68,16/9,.025,2500)
  cam.position.copy(eye);cam.lookAt(look);cam.updateMatrixWorld()
  return [hit?.object.name,+(hit?.distance/d.length()).toFixed(3),target.clone().project(cam).toArray().map(v=>+v.toFixed(4))]
 })
 paint()
 return {points,coords:truth.map(project),chance:chance(),perfect:grade(truth).score,base:grade([anchor,anchor,anchor]).score}
}
