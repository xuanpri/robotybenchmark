import {T,group,box,oval,bar,cyl,robot,lighting,bake,mat,pot,plate} from '../../../assets/kit'
import {oven} from '../../../assets/sets'
import {gpu,lens,v} from '../../../src/gate-camera'
function badge(p,x,n){
 const c=document.createElement('canvas');c.width=c.height=128
 const g=c.getContext('2d');g.fillStyle='#f9e9c2';g.fillRect(0,0,128,128);g.fillStyle='#153934';g.font='bold 114px sans-serif';g.textAlign='center';g.fillText(String(n),64,105)
 const tex=new T.CanvasTexture(c);tex.colorSpace=T.SRGBColorSpace
 box(p,new T.MeshBasicMaterial({map:tex,toneMapped:false}),x,.845,.964,.205,.205,.008)
}
export function create(width=1600){
 const height=width*5/8,scene=new T.Scene(),r=gpu(width,height),p=group(scene)
 lighting(scene)
 const cam=lens(v(-.72,3.52,8.7),v(-.24,1.2,0),34);cam.aspect=width/height;cam.updateProjectionMatrix()
 // Retain the bakehouse shell, rear cupboards, sink and fridge.
 oven(p,group(new T.Group()),2)
 const island=p.children.findIndex(o=>o.position.x===1.57&&o.position.z===1.27)
 if(island<0)throw Error('Missing kitchen island')
 p.remove(...p.children.slice(island))
 box(p,'porcelain',0,4.25,-3.94,12,1.4,.2)
 for(const x of [-3.6,3.6]){
  bar(p,'iron',[x,4.3,-1.5],[x,3,-1.5],.02);cyl(p,'teal',x,2.91,-1.5,.35,.23,.1);cyl(p,'lit',x,2.79,-1.5,.3,.02)
 }
 for(const x of [-2.56,2.56])for(const z of [-.86,.48])cyl(p,'rubber',x,.085,z,.109,.17)
 box(p,'teal',0,.475,-.18,5.56,.69,1.72,.08)
 box(p,'iron',0,.25,-.18,5.59,.065,1.76,.025)
 for(const x of [-1.8,0,1.8]){
  box(p,'marine',x,.497,.69,1.73,.39,.06,.03)
  box(p,'teal',x,.495,.729,1.68,.35,.035,.02)
  bar(p,'brass',[x-.24,.59,.78],[x+.24,.59,.78],.024)
  for(const dx of [-.24,.24])bar(p,'brass',[x+dx,.59,.735],[x+dx,.59,.78],.024)
 }
 box(p,'steel',0,.804,-.08,5.61,.15,1.93,.035)
 box(p,'iron',0,1.395,-.97,5.59,1.13,.14,.022)
 for(const x of [-2.73,2.73]){
  box(p,'steel',x,1.39,-.07,.18,1.13,1.92,.035)
  box(p,'teal',x,1.36,.884,.165,1.05,.042,.015)
  for(const y of [1,1.7])bar(p,'brass',[x,y,.9],[x,y,.93],.031)
 }
 box(p,'teal',0,1.997,-.08,5.67,.42,1.98,.066)
 box(p,'steel',0,1.80,-.04,5.63,.065,1.92,.015)
 box(p,'oak',0,2.22,-.08,5.7,.128,2,.03)
 box(p,'iron',0,2.003,.917,5.28,.27,.03,.019)
 for(let j=-8;j<=8;j++)box(p,'rubber',j*.173,2.003,.938,.10,.041,.017,.008)
 for(const x of [-2.35,-1.92,1.92,2.35]){
  bar(p,'steel',[x,2,.925],[x,2,.953],.122)
  bar(p,'rubber',[x,2,.953],[x,2,1.04],.095)
  box(p,'porcelain',x,2.045,1.044,.012,.05,.01)
 }
 for(const z of [-.52,-.06,.39])bar(p,'lit',[-2.6,1.75,z],[2.6,1.75,z],.025)
 for(const x of [-2.5,0,2.5]){const l=new T.PointLight(0xffd49e,.47,3);l.position.set(x,1.69,.51);scene.add(l)}
 const door=group(p,0,.722,.96);door.rotation.x=.99
 box(door,'glass',0,.01,.36,5.23,.038,.7,.01)
 for(const x of [-2.66,2.66])box(door,'iron',x,0,.36,.12,.10,.8,.028)
 for(const z of [.025,.72])box(door,'steel',0,0,z,5.35,.08,.068,.017)
 for(const x of [-2.34,2.34])bar(door,'iron',[x,0,.72],[x,.11,.72],.04)
 bar(door,'rubber',[-2.4,.11,.72],[2.4,.11,.72],.046)
 const breads=[]
 for(let i=0;i<5;i++){
  const x=(i-2)*1.04
  for(const dx of [-.38,.38])box(p,'iron',x+dx,.902,.11,.051,.05,1.45,.013)
  box(p,'iron',x,.951,.16,.97,.054,1.35,.042)
  for(const dx of [-.466,.466])box(p,'steel',x+dx,.987,.16,.034,.08,1.35,.014)
  for(const z of [-.5,.82])box(p,'steel',x,.987,z,.965,.076,.035,.011)
  box(p,'teal',x,.855,.927,.93,.20,.063,.02)
  badge(p,x,i+1)
  for(const dx of [-.3,.3])bar(p,'brass',[x+dx,.855,.96],[x+dx,.855,.983],.03)
  const loaf=group(scene,x,.975,.235),crust=mat('porcelain').clone(),score=mat('milk').clone()
  const body=oval(loaf,crust,0,.155,0,.421,.25,.514)
  body.geometry=new T.SphereGeometry(1,48,32)
  const pos=body.geometry.attributes.position
  for(let j=0;j<pos.count;j++){const y=pos.getY(j);pos.setY(j,Math.max(-.62,y));for(const k of [0,2]){const a=pos.getComponent(j,k);pos.setComponent(j,k,Math.sign(a)*Math.pow(Math.abs(a),.82))}}
  body.geometry.computeVertexNormals()
  for(const z of [-.23,0,.23]){
   const cut=oval(loaf,score,0,.155+.25*Math.sqrt(1-(z/.514)**2)-.014,z,.232,.030,.050)
   cut.rotation.order='YXZ';cut.rotation.y=-.44;cut.rotation.x=z*.97;cut.rotation.z=-z*.45
  }
  breads.push({loaf,crust,score})
 }
 const bot=robot(p,-3.12,1.15,1.04);bot.rotation.y=1.64
 box(p,'teal',3.74,.56,-.19,1.35,1.1,1.94,.045);box(p,'milk',3.74,1.145,-.19,1.44,.102,2,.03)
 box(p,'oak',3.65,1.23,.29,1.07,.066,.68,.036)
 for(let i=0;i<3;i++)oval(p,i===1?'sage':'clay',3.32+.31*i,1.375,.29,.15,.13,.14)
 pot(p,3.63,1.198,-.65,.71)
 for(let i=0;i<4;i++)cyl(p,'milk',-2.28,2.314+.05*i,-.32,.297,.06)
 for(let i=0;i<3;i++){cyl(p,'clay',1.45+i*.36,2.459,-.35,.151,.35);cyl(p,'oak',1.45+i*.36,2.653,-.35,.155,.055)}
 bake(p)
 return (values,verify=false)=>{
  breads.forEach(({loaf,crust,score},i)=>{
   const u=values[i];crust.color.setHSL(.095-.055*u,.49,.76-.55*u);score.color.copy(crust.color).lerp(new T.Color('#fff0ca'),.42);loaf.scale.y=.76+u*.60
  })
  const draw=()=>{r.render(scene,cam);return r.domElement.toDataURL().split(',')[1]}
  const image=draw()
  const masks=verify?breads.map(({loaf})=>{loaf.visible=false;const f=draw();loaf.visible=true;return f}):[]
  return {image,masks}
 }
}
