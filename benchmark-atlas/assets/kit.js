import * as T from 'three'
import {RoundedBoxGeometry} from 'three/addons/geometries/RoundedBoxGeometry.js'
import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js'
export {T}
const surface={}, shapes=new Map()
const palette={porcelain:'#f2e8d4',milk:'#f7f3e8',teal:'#315857',lake:'#458f95',marine:'#243c47',iron:'#526064',steel:'#aab9b5',rubber:'#293335',orange:'#df7a40',brass:'#bb995e',wood:'#a7764d',oak:'#cb9d6c',clay:'#bb795a',concrete:'#a9aea3',linen:'#abb7ae',leaf:'#54865f',sage:'#8fa86e',ink:'#293c40',red:'#b95442',glass:'#a8d2cc',water:'#44959b',lit:'#ffe4b1',card:'#c59969'}
function grain(kind){
  const c=document.createElement('canvas');c.width=c.height=128
  const ctx=c.getContext('2d'),px=ctx.createImageData(128,128);let seed=321
  for(let y=0;y<128;y++)for(let x=0;x<128;x++){
    seed=(Math.imul(seed,1664525)+1013904223)>>>0
    const noise=(seed/4294967296-.5)
    const line=kind==='wood'||kind==='oak'?12*Math.sin(y*.35+2*Math.sin(x*.046+y*.08))+6*Math.cos(1.1*y+x*.012):
      kind==='linen'?7*((x%3===0)+(y%3===0)):kind==='steel'?4*Math.sin(y*3):0
    const n=Math.min(255,236+noise*(kind==='concrete'?32:12)+line)
    px.data.set([n,n,n,255],4*(128*y+x))
  }
  ctx.putImageData(px,0,0);const tex=new T.CanvasTexture(c);tex.colorSpace=T.SRGBColorSpace;tex.anisotropy=4;return tex
}
export function mat(k){
 if(typeof k!=='string')return k
 if(!surface[k]){
  const metal=['steel','brass','iron'].includes(k),glass=k==='glass'
  surface[k]=new T.MeshStandardMaterial({color:palette[k]??k,roughness:glass?.18:metal?.38:.64,metalness:metal?.46:.04,
    map:['wood','oak','concrete','linen','steel','card'].includes(k)?grain(k):null,
    transparent:glass,opacity:glass?.28:1,depthWrite:!glass,emissive:k==='lit'?0xffc38b:0,emissiveIntensity:.55})
 }
 return surface[k]
}
function shape(id,fn){if(!shapes.has(id))shapes.set(id,fn());return shapes.get(id)}
export function group(p,x=0,y=0,z=0){const g=new T.Group();p.add(g);g.position.set(x,y,z);return g}
export function mesh(p,geom,m,x,y,z){const o=new T.Mesh(geom,mat(m));p.add(o);o.position.set(x,y,z);o.castShadow=m!=='glass';o.receiveShadow=true;return o}
export function box(p,m,x,y,z,w,h,d,bevel=0){
 const o=mesh(p,bevel?shape([w,h,d,bevel].join(),()=>new RoundedBoxGeometry(w,h,d,2,Math.min(bevel,w/3,h/3,d/3))):shape('cube',()=>new T.BoxGeometry()),m,x,y,z)
 if(!bevel)o.scale.set(w,h,d);return o
}
export function cyl(p,m,x,y,z,r,h,top=r,n=24){
 return mesh(p,shape(['c',top,r,h,n].join(),()=>new T.CylinderGeometry(top,r,h,n)),m,x,y,z)
}
export function oval(p,m,x,y,z,a,b,c){const o=mesh(p,shape('orb',()=>new T.SphereGeometry(1,20,12)),m,x,y,z);o.scale.set(a,b,c);return o}
export function bar(p,m,a,b,r=.05){
 const u=new T.Vector3(...a),v=new T.Vector3(...b),diff=v.clone().sub(u),mid=u.lerp(v,.5)
 const o=cyl(p,m,...mid.toArray(),r,diff.length());o.quaternion.setFromUnitVectors(new T.Vector3(0,1,0),diff.normalize());return o
}
export function pipe(p,m,points,r=.055){
 return mesh(p,new T.TubeGeometry(new T.CatmullRomCurve3(points.map(a=>new T.Vector3(...a))),points.length*7,r,8,false),m,0,0,0)
}
export function ring(p,m,x,y,z,r,tube){
 return mesh(p,shape(['r',r,tube].join(),()=>new T.TorusGeometry(r,tube,8,56)),m,x,y,z)
}
export function plate(p,title,sub,x,y,z,w=2,yaw=0){
 const c=document.createElement('canvas');c.width=768;c.height=190;const ctx=c.getContext('2d')
 ctx.fillStyle='#244241';ctx.fillRect(0,0,768,190);ctx.fillStyle='#e8985e';ctx.fillRect(24,22,10,146)
 ctx.fillStyle='#fff3d7';ctx.font='bold 67px sans-serif';ctx.fillText(title,55,88,684)
 ctx.font='32px monospace';ctx.fillStyle='#b7d3cb';ctx.fillText(sub,57,150,680)
 const map=new T.CanvasTexture(c);map.colorSpace=T.SRGBColorSpace;map.anisotropy=4
 const o=mesh(p,new T.BoxGeometry(w,w*190/768,.035),new T.MeshStandardMaterial({map,roughness:.72}),x,y,z);o.rotation.y=yaw;return o
}
export function bench(p,x,z,w=3,m='wood',h=1){
 box(p,m,x,h,z,w,.16,1.05,.035)
 for(const dx of [-w*.42,w*.42])for(const dz of [-.37,.37])box(p,'iron',x+dx,h/2,z+dz,.11,h,.11)
 box(p,'teal',x,h*.34,z,w-.17,.08,.77)
}
export function crate(p,x,y,z,w=1,m='wood'){
 box(p,m,x,y+w*.42,z,w,w*.84,w*.86,.035)
 for(const dy of [.1,.73])box(p,'oak',x,y+w*dy,z+w*.44,w,.085,.046)
 for(const dx of [-.43,.43])box(p,'oak',x+w*dx,y+w*.42,z+w*.44,.075,w*.78,.075)
 const brace=box(p,'oak',x,y+w*.42,z+w*.485,w*1.09,.07,.04);brace.rotation.z=.53
}
export function pot(p,x,y,z,s=.7){
 cyl(p,'clay',x,y+s*.22,z,s*.24,s*.45,s*.3)
 cyl(p,'rubber',x,y+s*.45,z,s*.25,.025)
 for(let i=0;i<9;i++){const a=i*2.399,dy=s*(.56+(i%3)*.20)
 const leaf=oval(p,i%2?'leaf':'sage',x+s*.18*Math.cos(a),y+dy,z+s*.18*Math.sin(a),s*.105,s*.30,s*.069)
 leaf.rotation.z=-.65*Math.cos(a);leaf.rotation.x=.65*Math.sin(a)}
}
export function robot(p,x,z,s=1){
 const g=group(p,x,0,z);g.scale.setScalar(s)
 for(const dx of [-.30,.30]){
   const wheel=cyl(g,'rubber',dx,.23,0,.225,.13);wheel.rotation.z=Math.PI/2
   const rim=cyl(g,'steel',dx*1.18,.23,0,.12,.032);rim.rotation.z=Math.PI/2
 }
 box(g,'milk',0,.42,0,.63,.5,.62,.12);box(g,'teal',0,.53,.313,.42,.095,.035,.02)
 cyl(g,'iron',0,.78,0,.13,.27)
 box(g,'porcelain',0,1,0,.65,.39,.48,.12);box(g,'ink',0,1,.227,.53,.22,.055,.07)
 for(const dx of [-.13,.13])oval(g,'lake',dx,1,.263,.045,.045,.02)
 for(const dx of [-.39,.39]){oval(g,'steel',dx,.57,0,.12,.12,.12);bar(g,'porcelain',[dx,.55,0],[dx*1.16,.34,.13],.069);oval(g,'rubber',dx*1.16,.32,.14,.08,.08,.08)}
 return g
}
export function lighting(scene){
 scene.background=new T.Color('#dce5dd')
 scene.add(new T.HemisphereLight(0xfff1d9,0xb2c9cd,1.65))
 const sun=new T.DirectionalLight(0xffe1b4,2.85);sun.position.set(-5,15,9);sun.castShadow=true
 sun.shadow.mapSize.set(2048,2048);Object.assign(sun.shadow.camera,{left:-11,right:11,top:11,bottom:-11,near:.2,far:48});sun.shadow.normalBias=.018;sun.shadow.bias=-.00012;scene.add(sun)
 const fill=new T.DirectionalLight(0xb6e4ed,1.35);fill.position.set(8,7,-5);scene.add(fill)
}
// Batch static draw calls by material, preserving geometry, bevel normals and UVs.
export function bake(g){
 g.updateWorldMatrix(true,true);const inv=g.matrixWorld.clone().invert(),batches=new Map()
 g.traverse(o=>{if(!o.isMesh)return
   const geo=o.geometry.index?o.geometry.toNonIndexed():o.geometry.clone()
   geo.applyMatrix4(new T.Matrix4().multiplyMatrices(inv,o.matrixWorld))
   for(const name of Object.keys(geo.attributes))if(!['position','normal','uv'].includes(name))geo.deleteAttribute(name)
   if(!batches.has(o.material))batches.set(o.material,[]);batches.get(o.material).push(geo)
 })
 g.clear()
 for(const [m,geos] of batches){const o=new T.Mesh(mergeGeometries(geos),m);g.add(o);o.castShadow=!m.transparent;o.receiveShadow=true;for(const geo of geos)geo.dispose()}
}
