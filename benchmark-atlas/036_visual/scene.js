import {T,group,box,bar,cyl,robot,lighting,bake,mat} from '../assets/kit'
import {otherSets} from '../assets/annex'
import {gpu,lens,v} from '../src/gate-camera'
const lanes=[-.133,1.313],clamp=x=>Math.min(1,Math.max(0,x))
export function position([u,s],t,p){
 const a=u+s*(p?(t<2?6+t:10-t):t)
 return -1.82+4.82*(1-Math.abs((a%2+2)%2-1))
}
function build(n){
 const scene=new T.Scene();lighting(scene)
 const fixed=group(scene),mobile=group(scene)
 otherSets.clean(fixed,mobile,n)
 const table=fixed.children.find(o=>o.isGroup&&o.position.x===.57)
 table.position.set(-3.55,0,-.33);table.rotation.y=Math.PI/2
 const bots=mobile.children.slice(0,n),cart=mobile.children[n]
 cart.rotation.y=Math.PI
 box(cart,'porcelain',0,.685,0,.095,.011,.48)
 box(cart,'porcelain',0,.485,.244,.095,.38,.01)
 for(const [i,g] of bots.entries()){
  g.children[1].material=mat(['milk','lake','orange'][i])
  cyl(g,'iron',0,.165,0,.352,.024)
  cyl(g,'milk',.09,.36,0,.101,.013)
  for(let j=-2;j<=2;j++)box(g,'rubber',j*.039,.26,.31,.016,.036,.025)
 }
 for(const [i,x] of lanes.entries()){
  for(const dx of [-.8,.8])box(fixed,i?'#ffc277':'#f9f5e4',x+dx,.053,.77,.043,.006,2.89)
  for(const dx of [-.415,.415])box(fixed,'teal',x+dx,.046,.77,.033,.007,2.89)
  for(const z of [-.84,2.47]){
   box(fixed,i?'#eb9e52':'teal',x,.012,z,.42,.019,.38,.009)
   for(let a=0;a<=i;a++)box(fixed,'milk',x+(a-i/2)*.117,.024,z,.056,.007,.235)
  }
 }
 for(const x of [-1.82,3])box(fixed,'clay',x,.045,.78,.048,.006,2.89)
 const body=robot(scene,0,0)
 const mast=group(body)
 cyl(mast,'steel',0,.2,0,.038,.4);box(mast,'teal',0,.43,0,.22,.13,.15,.035)
 cyl(mast,'ink',0,.43,.08,.045,.04).rotation.x=Math.PI/2
 mast.position.y=1.18
 const grips=group(body)
 for(const dx of [-.35,.35])bar(grips,'porcelain',[dx,.58,.07],[dx,.83,.44],.055)
 for(const side of [-1,1]){
  box(fixed,'porcelain',side*5.98,1.66,0,.14,3.34,8)
  box(fixed,'wood',side*5.88,.08,0,.08,.16,8)
 }
 box(fixed,'oak',0,-.15,0,80,.13,80)
 bake(fixed)
 const full=lens(v(.45,6.74,5.34),v(.24,.35,.56),49)
 const limited=lens(v(0,1,0),v(0,0,0))
 for(const c of [full,limited]){c.aspect=1.6;c.updateProjectionMatrix()}
 return {scene,bots,body,grips,cart,full,limited}
}
export function studio(w=832){
 const renderer=gpu(w,w*5/8),cache=new Map()
 return function draw(j,t,l=false,hide=-1,choice=j.winner,start=j.gold){
  if(!cache.has(j.n))cache.set(j.n,build(j.n))
  const {scene,bots,body,grips,cart,full,limited}=cache.get(j.n)
  const prep=clamp((t-3)/2),align=clamp((t-5)/2),push=clamp((t-start)/4)
  const x=-2.71+(lanes[choice-1]+2.71)*align,z=2.51-3.51*push
  const lift=z=>.042*clamp(Math.min((2.47-z)/.46,(z+.91)/.46))
  cart.position.set(x,lift(z),z)
  body.children.at(-2).scale.y=Math.max(.001,1-prep)
  body.position.set(.59+(x-.59)*prep,lift(z+.78),z+.78);body.rotation.y=Math.PI;body.visible=!l;grips.visible=prep===1
  bots.forEach((b,i)=>{
   b.position.set(position(j.bots[i],t,j.p),.007,[-.30,1.40,.55][i])
   b.visible=hide!==-2&&hide!==i
   b.rotation.y=Math.sign(position(j.bots[i],t+.0001,j.p)-b.position.x)*Math.PI/2
  })
  limited.position.copy(body.position);limited.position.y+=1.03+.58*(1-prep)
  limited.fov=86-prep*50;limited.updateProjectionMatrix()
  limited.lookAt(v(.59,.12,.64).lerp(v(x,.49,z+.28),prep))
  renderer.render(scene,l?limited:full)
  return renderer.domElement
 }
}
