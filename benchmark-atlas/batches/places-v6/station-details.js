import {bar,box,cyl,group,ring,oval} from '../../assets/kit'

// Redressed landing fixtures are independent of the simulation clock.
export function curbStation(p,x,z){
 const g=group(p,x,0,z)
 for(let i=-3;i<4;i++)for(let j=-1;j<2;j++){
  box(g,'concrete',i*.49,.012,j*.43,.479,.024,.421,.008)
 }
 box(g,'iron',0,.055,0,.34,.08,.28,.018)
 box(g,'teal',0,.49,0,.15,.86,.13,.025)
 const head=group(g,0,.91,0);head.rotation.y=-2.2
 box(head,'brass',0,0,0,.24,.32,.16,.034)
 const switchFace=cyl(head,'steel',0,.018,.095,.073,.034);switchFace.rotation.x=Math.PI/2
 for(const dx of [-.077,.077])oval(head,'iron',dx,-.11,.089,.014,.014,.008)
 for(let j=0;j<8;j++)for(let k=0;k<3;k++)cyl(g,'brass',-.78+j*.16,.033,-.63+k*.12,.033,.021)
}
export function liftStation(p,x,z){
 const g=group(p,x,0,z)
 box(g,'iron',0,.06,0,.59,.12,.44,.023)
 box(g,'teal',0,.40,0,.43,.61,.32,.04)
 box(g,'steel',0,.73,0,.53,.08,.41,.024)
 for(const s of [-1,1]){
  box(g,'iron',s*.14,.80,0,.09,.13,.21,.025)
  bar(g,'brass',[s*.14,.83,-.02],[s*.14,.98,-.13],.025)
 }
 bar(g,'rubber',[-.17,.98,-.13],[.17,.98,-.13],.042)
 for(let j=0;j<5;j++)box(g,'iron',-.22,.29+j*.055,.01,.022,.022,.18)
 for(const dx of [-.10,.10]){
  bar(g,'steel',[dx,.13,-.15],[dx,.13,-.34],.029)
  bar(g,'steel',[dx,.13,-.34],[dx,.035,-.38],.029)
 }
}
export function saddleBasket(p){
 const g=group(p,1.02,0,2.12)
 for(let j=0;j<7;j++){
  const r=.40+j*.008
  ring(g,'wood',0,.17+j*.026,0,r,.019).rotation.x=Math.PI/2
 }
 for(const s of [-1,1]){
  bar(g,'oak',[s*.38,.31,-.13],[s*.38,.47,-.13],.022)
  bar(g,'oak',[s*.38,.47,-.13],[s*.38,.47,.13],.022)
  bar(g,'oak',[s*.38,.47,.13],[s*.38,.31,.13],.022)
 }
}

export function harvestTrolley(p,x,z){
 const g=group(p,x,0,z)
 for(const s of [-1,1]){
  for(const t of [-1,1]){
   cyl(g,'rubber',s*.31,.11,t*.22,.095,.075).rotation.z=Math.PI/2
   box(g,'steel',s*.31,.21,t*.22,.055,.18,.08)
  }
  bar(g,'teal',[s*.33,.29,-.22],[s*.33,.84,-.32],.034)
 }
 bar(g,'rubber',[-.33,.84,-.32],[.33,.84,-.32],.045)
 box(g,'teal',0,.28,0,.79,.085,.55,.025)
 box(g,'wood',0,.35,0,.73,.06,.49)
 for(const s of [-1,1]){
  for(const t of [-1,1])box(g,'oak',s*.35,.49,t*.22,.055,.30,.055)
  for(const h of [.414,.524,.625]){
   box(g,'oak',s*.37,h,0,.04,.085,.49,.007)
   box(g,'wood',0,h,s*.245,.72,.085,.033,.006)
  }
 }
}
export function hookStand(p,x,z){
 const g=group(p,x,0,z)
 box(g,'iron',0,.045,0,.54,.09,.34,.02)
 for(const s of [-1,1]){
  box(g,'teal',s*.20,.43,0,.065,.81,.10)
  box(g,'brass',s*.20,.82,0,.14,.06,.19,.015)
 }
 bar(g,'steel',[-.38,.89,0],[.29,.89,0],.034)
 bar(g,'rubber',[-.39,.89,0],[-.20,.89,0],.049)
 bar(g,'steel',[.29,.89,0],[.36,.80,0],.032)
 bar(g,'steel',[.36,.80,0],[.30,.74,0],.029)
}
