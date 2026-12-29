import {T,box,bar,group,ring,cyl,lighting,robot,bake,pipe} from '../assets/kit'
import {otherSets} from '../assets/annex'
import {gpu,lens,v} from '../src/gate-camera'
export function moisture([a,r,e],t,p){return 1-(1-a)*Math.exp(-(r-e)*(p?2+Math.abs(t-2):t))}
const clamp=x=>Math.min(1,Math.max(0,x)),angle=u=>(u-.5)*4.6
function dial(p,x,i){
 const c=document.createElement('canvas');c.width=c.height=512
 const ctx=c.getContext('2d');ctx.translate(256,256)
 ctx.fillStyle='#fff4da';ctx.fillRect(-256,-256,512,512)
 function arc(a,b,r,w,color){
 ctx.strokeStyle=color;ctx.lineWidth=w;ctx.beginPath();ctx.arc(0,0,r,angle(a)-Math.PI/2,angle(b)-Math.PI/2);ctx.stroke()}
 arc(0,1,202,36,'#e1d5bd');arc(.49,.57,202,56,'#199761')
 for(let k=0;k<=40;k++){
 ctx.save();ctx.rotate(angle(k/40));ctx.fillStyle='#183c3c';ctx.fillRect(-2,-180,4,k%4?11:23);ctx.restore()
 }
 ctx.fillStyle='#153b39';ctx.textAlign='center';ctx.font='bold 78px sans-serif';ctx.fillText(''+(i+1),0,141)
 const map=new T.CanvasTexture(c);map.colorSpace=T.SRGBColorSpace
 const face=new T.Mesh(new T.CircleGeometry(.57,80),new T.MeshBasicMaterial({map}));face.position.set(x,1.72,2.41);p.add(face)
}
function build(n){
 const scene=new T.Scene();lighting(scene)
 const f=group(scene),m=group(scene)
 otherSets.green(f,m,2)
 m.clear()
 for(const o of f.children)if(o.position.z===3.34&&o.position.y===1.65&&Math.abs(o.position.x)<2)o.position.x=Math.sign(o.position.x)*2.7
 for(const o of [...f.children])if([.2,2.05].includes(o.position.x)&&o.position.z>2)f.remove(o)
 box(f,'concrete',0,-.10,5.03,12,.18,2.1)
 const xs=Array.from({length:n},(_,i)=>(i-(n-1)/2)*1.48)
 bar(f,'teal',[-2.64,.45,1.89],[2.64,.45,1.89],.108)
 pipe(f,'steel',[[2.64,.45,1.89],[3.98,.45,1.89],[3.98,.45,.57],[3.98,1.10,.57]],.085)
 const meters=xs.map((x,i)=>{
  box(f,'teal',x,.86,2.15,.61,1.72,.26,.055)
  box(f,'iron',x,.06,2.15,.92,.12,.56,.04)
  for(const dx of [-.38,.38])cyl(f,'steel',x+dx,.13,2.15,.035,.04)
  const shell=cyl(f,'teal',x,1.72,2.24,.64,.31,.64,64);shell.rotation.x=Math.PI/2
  ring(f,'steel',x,1.72,2.39,.586,.034);dial(f,x,i)
  const needle=group(m,x,1.72,2.44)
  box(needle,'#c4311e',0,.235,0,.064,.47,.026,.008)
  cyl(f,'iron',x,1.72,2.47,.057,.05).rotation.x=Math.PI/2
  bar(f,'brass',[x,.45,1.89],[x,.76,2.54],.085)
  const valve=group(m,x,.76,2.54)
  ring(valve,'orange',0,0,0,.235,.04)
  for(let k=0;k<3;k++)bar(valve,'orange',[0,0,0],[.23*Math.sin(k*2*Math.PI/3),.23*Math.cos(k*2*Math.PI/3),0],.027)
  box(valve,'milk',0,.226,.03,.06,.056,.028)
  bar(f,'steel',[x,.76,2.01],[x,.76,1.76],.057)
  bar(f,'steel',[x,.76,1.76],[x,2.26,1.76],.04)
  bar(f,'steel',[x,2.26,1.76],[x,2.26,.57],.04)
  cyl(f,'brass',x,2.17,.75,.07,.18)
  const water=cyl(m,'lake',x,1.65,.75,.022,.88)
  return {needle,valve,water}
 })
 bake(f)
 const body=robot(scene,0,0)
 const arm=group(body)
 bar(arm,'porcelain',[.36,.58,0],[.2,.76,.45],.065)
 bar(arm,'iron',[.2,.76,.45],[0,.76,.63],.06)
 const full=lens(v(0,2.16,7.42),v(0,1.32,2.22),37)
 const limited=lens(v(0,1,0),v(0,1,1))
 for(const c of [full,limited]){c.aspect=1.6;c.updateProjectionMatrix()}
 return {scene,meters,body,arm,xs,full,limited}
}
export function studio(){
 const renderer=gpu(832,520),cache=new Map()
 return function draw(j,t,l=false,hide=-1,choice=j.winner,start=j.gold){
  if(!cache.has(j.n))cache.set(j.n,build(j.n))
  const {scene,meters,body,arm,xs,full,limited}=cache.get(j.n)
  const prep=clamp((t-3)/2),move=clamp(t-5),turn=clamp((t-start)/3)
  const x=move*xs[choice-1],z=4.85-1.41*prep-.27*move
  body.position.set(x,0,z);body.rotation.y=Math.PI;body.visible=!l
  arm.visible=t>=start
  meters.forEach(({needle,valve,water},i)=>{
   needle.visible=hide!==-2&&hide!==i
   needle.rotation.z=-angle(moisture(j.bots[i],choice===i+1?Math.min(t,start+3):t,j.p))
   valve.rotation.z=choice===i+1?-turn*Math.PI/2:0
   water.visible=i+1!==choice||turn<1
  })
  limited.position.set(x,1.03,z);limited.fov=69-prep*21;limited.updateProjectionMatrix()
  limited.lookAt(v(x,1.53-prep*.85,2.47))
  renderer.render(scene,l?limited:full);return renderer.domElement
 }
}
