// Shared construction details; all positions and dimensions are in metres.
import {group,box,cyl,bar,oval,ring,crate} from '../../assets/kit'
export {group,box,cyl,bar,oval,ring,crate}
export const sides=[-1,1],laneX=i=>i?1.52:-1.52
export function footing(p,x,z,h,m='teal'){
 box(p,'iron',x,.035,z,.32,.07,.32,.014)
 for(const d of sides)cyl(p,'brass',x+d*.11,.084,z+.1,.026,.025,.026,6)
 box(p,m,x,h/2,z,.13,h,.15,.016)
}
export function counter(p,x,z,w,d,h=.88,m='oak'){
 for(const dx of sides)for(const dz of sides){const a=x+dx*(w*.5-.13),b=z+dz*(d*.5-.12)
 box(p,'iron',a,h*.5,b,.09,h,.09);box(p,'rubber',a,.04,b,.14,.08,.14,.018)}
 box(p,m,x,h,z,w,.14,d,.036);box(p,'teal',x,h-.11,z+d*.48,w-.08,.10,.065)
}
export function basin(p,x,z,w,d,h,m='porcelain'){
 box(p,m,x,.11,z,w,.20,d,.055)
 for(const s of sides){box(p,m,x+s*(w/2-.055),h/2,z,.11,h,d,.035);box(p,m,x,h/2,z+s*(d/2-.055),w,h,.11,.035)}
}
export function rim(p,m,x,y,z,r,t=.035){const o=ring(p,m,x,y,z,r,t);o.rotation.x=Math.PI/2;return o}
export function vessel(p,x,y,z,r,h,m='porcelain'){
 cyl(p,m,x,y+h/2,z,r*.84,h,r);rim(p,'steel',x,y+h,z,r)
 cyl(p,'ink',x,y+h+.001,z,r*.90,.014)
}
export function rack(p,x,z,w,h=1.7){
 for(const s of sides)for(const d of sides)footing(p,x+s*w*.46,z+d*.32,h)
 for(const y of [.18,h*.54,h]){box(p,'oak',x,y,z,w,.09,.80);box(p,'teal',x,y-.05,z+.38,w,.08,.055)}
}
export function rail(p,x,z,w,h=.85){
 for(const s of [-1,0,1]){footing(p,x+s*w*.47,z,h);bar(p,'steel',[x+s*w*.47,h-.09,z],[x+s*w*.47,h+.06,z],.05)}
 for(const y of [h,h*.48])bar(p,'steel',[x-w/2,y,z],[x+w/2,y,z],.045)
}
export function screen(p,x,z,w,h,m='wood'){
 for(const s of sides)footing(p,x+s*w*.47,z,h)
 box(p,m,x,h*.54,z,w-.12,h*.86,.11,.026)
 box(p,'oak',x,h,z,w+.12,.09,.19,.025)
}
export function chute(p,a,b,width,m='steel'){
 const dx=b[0]-a[0],dz=b[2]-a[2],dy=b[1]-a[1],len=Math.hypot(dx,dz)
 const g=group(p,(a[0]+b[0])/2,(a[1]+b[1])/2,(a[2]+b[2])/2)
 g.rotation.order='YXZ';g.rotation.y=Math.atan2(dx,dz);g.rotation.x=-Math.atan2(dy,len)
 box(g,m,0,0,0,width,.09,Math.hypot(len,dy),.018)
 for(const s of sides)box(g,'teal',s*width*.49,.085,0,.046,.16,Math.hypot(len,dy))
}
export function gear(p,x,y,z,r,n=14){
 const g=group(p,x,y,z);cyl(g,'brass',0,0,0,r*.86,.14);rim(g,'oak',0,.08,0,r*.55,.035)
 for(let i=0;i<n;i++){const a=i*Math.PI*2/n;box(g,'brass',Math.sin(a)*r*.88,0,Math.cos(a)*r*.88,r*.25,.16,r*.23).rotation.y=a}
 cyl(g,'steel',0,.1,0,r*.16,.23);bar(g,'ink',[0,.09,0],[r*.78,.09,0],.04);return g
}
export function wheel(p,x,y,z,r=.24){ring(p,'clay',x,y,z,r,.04);for(const a of [0,1.05,2.1])bar(p,'steel',[x-r*Math.cos(a),y-r*Math.sin(a),z],[x+r*Math.cos(a),y+r*Math.sin(a),z],.023)}
export function glazed(p,x,z,w,h){
 for(const s of sides)footing(p,x+s*w*.49,z,h)
 box(p,'glass',x,h*.55,z,w-.12,h*.85,.05)
 for(const y of [.13,h*.5,h])box(p,'teal',x,y,z,w,.07,.09)
}
export function crateStand(p,x,z){rack(p,x,z,1.35,1.04);crate(p,x,.24,z,.45);crate(p,x,1.10,z,.49)}
export function awning(p,x,z,w,h,m='linen'){
 for(const s of sides){footing(p,x+s*w*.47,z-.24,h);bar(p,'steel',[x+s*w*.47,h-.38,z-.24],[x+s*w*.47,h,z+.40],.036)}
 for(let j=0;j<8;j++)box(p,j%2?m:'porcelain',x+w*((j+.5)/8-.5),h,z,w/8+.01,.09,1.10).rotation.x=.12
}
export function tree(p,x,z,h){
 cyl(p,'oak',x,h*.41,z,.14,h*.82,.09,9)
 for(const s of sides){bar(p,'oak',[x,h*.53,z],[x+s*.51,h*.80,z-.12],.07);oval(p,'leaf',x+s*.46,h*.84,z-.26,.63,.49,.52)}
 oval(p,'sage',x,h,z-.30,.68,.46,.53)
}
export function walkway(p,x,z,w,d,m='concrete'){
 box(p,m,x,.012,z,w,.04,d,.014);for(const s of sides)box(p,'steel',x+s*w*.495,.04,z,.034,.025,d)
}
