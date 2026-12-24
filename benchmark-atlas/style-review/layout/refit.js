import active from './active.json'
import {box,group,bar,cyl,oval,ring,pipe,mat,pot,crate} from '../../assets/kit'
import {wall,panes,paving,fence,sideWall,drawers,storage,vent,panel,planting} from '../palette/places'
export const revised=id=>active.includes(id.slice(0,2))
export const framing={
 '40':[[3.35,6.64,7.85],[0,.75,.17],43],
 '42':[[-2.92,7.95,6.42],[0,.69,.13],45],
 '43':[[3.36,9.09,6.54],[0,.52,.02],43],
 '46':[[2.48,7.32,-6.61],[0,.91,-.53],49],
 '05':[[-1.22,9.30,3.75],[.14,.86,.35],40],
 '50':[[1.21,8.11,-2.74],[.24,1.04,.22],52],
 '52':[[2.74,5.76,-7.21],[0,.94,-.3],46],

 '30':[[-2.22,8.26,-3.13],[0,.79,-.38],47],
 '32':[[2.95,5.94,7.99],[0,1.14,-.64],41],
 '35':[[-.47,8.72,-4.41],[0,.41,-.95],43],

 '13':[[3.9,6.72,8.67],[0,1.32,.32],46],
 '14':[[4.25,6.47,8.03],[0,.86,-.21],47],
 '15':[[4.24,6.65,8.32],[0,.66,.37],42],
 '17':[[1.05,9.35,-2.32],[.23,.41,-.43],44],

 '06':[[1.2,8.8,4.3],[.1,.95,.34],59],
 '11':[[-4.15,6.45,6.9],[0,.72,-.22],60],
}
const sides=[-1,1]
function plinth(g,x,z,w,d,h){
 box(g,'marine',x,h/2,z,w,h,d,.022)
 box(g,'steel',x,h,z,w+.05,.038,d+.05,.012)
}
function doors(g,x,z,w,h){
 box(g,'teal',x,h/2,z+.35,w,h,.68,.024)
 for(const s of sides){
  box(g,'porcelain',x+s*w*.244,h*.54,z,w*.47,h*.8,.045,.015)
  bar(g,'steel',[x+s*.09,h*.48,z-.05],[x+s*.09,h*.76,z-.05],.019)
 }
 box(g,'wood',x,h-.028,z-.01,w+.05,.078,.085,.009)
}
function seat(g,x,z,w,y=0){
 for(const s of sides)box(g,'teal',x+s*w*.39,y+.23,z,.11,.46,.48)
 for(let i=0;i<3;i++)box(g,'oak',x,y+.49,z-.19+i*.19,w,.085,.164,.02)
 for(const s of sides)bar(g,'iron',[x+s*w*.39,y+.31,z+.22],[x+s*w*.39,y+.98,z+.30],.04)
 for(const h of [.74,.93])box(g,'wood',x,y+h,z+.28,w,.16,.071,.018)
}
function drain(g,x,z,w){
 box(g,'iron',x,.016,z,w,.023,.145)
 for(let j=.035;j<w;j+=.09)box(g,'steel',x-w/2+j,.031,z,.038,.016,.14)
}
function deck(g,x,z,w,d,y){
 for(const s of sides)box(g,'teal',x+s*w*.4,y-.113,z,.13,.16,d)
 const count=Math.ceil(d/.21)
 for(let i=0;i<count;i++)box(g,'oak',x,y-.04,z-d/2+(i+.5)*d/count,w,.08,d/count-.011,.008)
 for(const s of sides)box(g,'wood',x+s*w/2,y-.075,z,.078,.15,d)
}
export function refit(parent,id,prep,l2){
 if(!revised(id))return
 const n=id.slice(0,2),p=group(parent),q=prep?group(prep):p
 switch(n){
 case '02':
  paving(p,0,1.87,7.93,3.96,.54,'#cfbfaa')
  for(let j=0;j<24;j++)box(p,'teal',-2.86+j*.215,.022,.59,.197,.023,.95,.008)
  for(const z of [.09,1.09])box(p,'steel',-.39,.023,z,5.16,.023,.046)
  plinth(q,2.8,2.97,1.49,.86,.074)
  break
 case '03':
  cyl(p,'teal',0,.421,-.65,1.55,.8)
  cyl(p,'wood',0,.069,-.65,1.59,.11)
  doors(q,2.9,2.46,1.49,.695)
  drawers(q,1.76,2.94,.75,.76)
  box(q,'wood',2.53,.076,2.5,2.30,.13,.072)
  break
 case '05':
  paving(p,0,1.66,8.1,4.42,.58,'#d2c7b5')
  doors(q,2.85,2.475,1.58,.76)
  for(const s of sides){
   box(q,'teal',2.85+s*.79,.46,2.98,.084,.90,1.0,.022)
   box(q,'oak',2.85+s*.79,.93,2.98,.094,.06,1.02)
  }
  box(q,'steel',2.85,.822,2.47,1.67,.09,.064,.014)
  for(const x of [2.34,2.85,3.36])box(q,'linen',x,1.29,3.345,.492,.7,.027,.01)
  bar(q,'brass',[2.23,1.58,3.27],[3.47,1.58,3.27],.032)
  drawers(p,-3.47,1.31,1.21,.83);pot(p,-3.72,.877,1.32,.58)
  break
 case '06':
  for(const x of [-.16,1.91]){
   for(const z of [-.62,1.06]){
    box(p,'marine',x,1.21,z,.14,2.42,.14)
    plinth(p,x,z,.29,.3,.15)
    box(p,'brass',x,1.12,z,.155,.15,.155)
   }
   box(p,'steel',x,2.42,.22,.15,.127,1.87)
  }
  for(const x of [-1.35,-.08]){
   plinth(p,x,2.19,.64,.52,.14)
   box(p,'teal',x,.505,2.19,.5,.81,.411,.042)
   box(p,'linen',x,.94,2.19,.57,.092,.47,.02)
   box(p,'iron',x,.99,2.19,.17,.036,.32,.01)
   vent(p,x,.47,2.407,.36)
  }
  break
 case '07':
  for(const x of [-2.72,-.63,1.46,3.55])box(p,'iron',x,.005,2.17,.019,.009,3.61)
  for(const z of [1.85,3.58])box(p,'linen',4.19,.014,z,1.71,.018,.071)
  for(const x of [3.37,5.01])box(p,'linen',x,.014,2.71,.071,.018,1.74)
  for(let i=0;i<8;i++)box(p,'porcelain',-4.44+i*.98,.011,.86,.52,.016,.06)
  break
 case '08':
  parent.traverse(o=>{if(o.isMesh&&o.material===mat('orange')&&o.position.z< -2.8)o.material=mat('iron')})
  for(const x of [-3.94,3.98]){
   plinth(p,x,-1.02,.42,2.73,.146)
   for(const z of [-2.24,.20])box(p,'teal',x,1.08,z,.154,2.16,.17)
  }
  break
 case '09':
  for(const [x,z] of [[-1.3,-.2],[1.3,-1.85]]){
   box(p,'porcelain',x,.021,z+.556,1.79,.042,.074)
   for(const s of sides){
    box(p,'steel',x+s*.858,.016,z,.06,.032,1.05)
    box(p,'brass',x+s*.858,.04,z+.53,.13,.064,.14)
   }
  }
  paving(p,0,2.34,3.91,2.46,.61,'#949f97')
  drain(p,0,3.48,3.85)
  break
 case '11':
  for(const x of [4.22,5.10])for(const z of [-2.56,-1.39,-.14,1.11,2.37])bar(p,'teal',[x,2.85,z],[x,3.65,z],.032)
  for(const z of [2.18,3.50])box(p,'oak',1.58,2.923,z,5.83,.192,.082)
  for(const x of [-.74,1.63,4.01]){
   box(p,'steel',x,.76,2.84,.30,.4,.31,.02)
   box(p,'teal',x,2.81,2.84,.11,.12,1.34)
  }
  seat(p,-3.63,2.76,2.25,.56)
  for(let j=-7;j<=7;j++)box(p,'linen',j*.78,.567,2.07,.016,.012,2.04)
  for(const x of [-2.1,-.34]){
   for(const z of [-1.97,.27])box(p,'teal',x,.75,z,.10,1.5,.326)
   for(let i=0;i<17;i++){const a=i*Math.PI/16
    box(p,'wood',x,1.5+1.12*Math.sin(a),-.85+1.12*Math.cos(a),.106,.32,.235).rotation.x=-a}
  }
  break
 case '12':{
  const shop=group(p,-4.46,0,-2.84)
  panes(shop,1.08,1.39,0,2.02,1.27)
  const end=group(shop,0,0,-.21);end.rotation.y=-Math.PI/2;panes(end,0,1.39,0,.45,1.27)
  box(shop,'teal',1.03,.34,-.18,2.22,.68,.50)
  for(const x of [2.71,4.01]){
   box(p,'teal',x,1.11,-2.93,.16,2.22,.17)
   plinth(p,x,-2.93,.26,.26,.16)
  }
  box(p,'wood',3.36,2.22,-3.27,1.56,.16,.96)
  box(p,'oak',3.36,.06,-3.27,1.56,.12,.96)
  for(const s of sides)for(let j=0;j<4;j++)box(p,'linen',s*(1.93+j*.91),.073,-2.36,.887,.145,.16)
  break}
 case '13':
  paving(p,0,1.97,8.3,3.74,.79,'#c1bfb2')
  for(const s of sides){
   wall(p,s*3.45,-.12,1.38,3.28)
   sideWall(p,s,-1.13,2.23,3.29)
   for(const x of [s*.34,s*2.71]){
    box(p,'steel',x,1.98,.06,.149,3.96,.22)
    box(p,'teal',x,.22,.08,.19,.44,.27)
   }
   box(p,'teal',s*1.52,3.96,.035,2.52,.19,.26)
   for(const z of [.31,.38,.45])box(p,'iron',s*1.52,.019,z,2.32,.026,.032)
  }
  box(p,'porcelain',0,1.99,-.06,.54,3.98,.21)
  box(p,'teal',0,.015,1.05,8.32,.012,.078)
  plinth(q,2.93,2.98,1.01,1.03,.14)
  break
 case '14':
  paving(p,0,2.12,10.62,2.45,.78,'#c3bdac')
  for(const x of [-4.2,0,4.2]){
   box(p,'teal',x,2.69,-2.25,.125,.125,2.81)
   bar(p,'steel',[x,2.24,-3.56],[x,2.68,-2.48],.045)
  }
  for(const x of [-4.2,-2.03,2.03,4.2]){
   plinth(p,x,3.14,.26,.28,.14)
   box(p,'teal',x,1.23,3.14,.112,2.46,.114)
   bar(p,'steel',[x,1.97,3.14],[x,2.41,2.6],.04)
  }
  for(const x of [-3.12,3.12]){
   seat(p,x,2.76,1.86)
   box(p,'oak',x,2.46,3.15,2.41,.14,.16)
   box(p,'glass',x,2.48,2.83,2.35,.086,.67)
   fence(p,x,.96,2.16)
  }
  box(p,'porcelain',0,.028,.86,10.66,.048,.144)
  break
 case '15':
  for(const z of [-1.87,-.19])for(let j=0;j<39;j++){
   const x=-3.92+j*.205
   oval(p,j%3?'concrete':'iron',x,.037,z+.034*Math.sin(j),.117,.076,.12)
  }
  box(q,'wood',2.94,1.659,3.535,1.56,.128,.067)
  break
 case '17':
  deck(p,-.24,1.19,3.91,.83,.055)
  for(const x of [-1.97,-.25,1.46])for(const z of [.85,1.52])cyl(p,'wood',x,-.14,z,.087,.39)
  for(const x of [-2.17,1.77])box(p,'steel',x,.069,1.19,.114,.026,.87)
  break
 case '18':
  for(const x of [-1.74,-1.117,-.49]){
   box(p,'teal',x,.94,1.05,.058,1.88,.127)
   for(const y of [.17,.84,1.69])cyl(p,'steel',x,y,1.123,.027,.028).rotation.x=Math.PI/2
  }
  for(const y of [.19,.88,1.62])box(p,'wood',-1.115,y,1.05,1.33,.066,.111)
  paving(p,.45,2.52,8.32,2.04,.67,'#bcb6a6')
  seat(p,3.52,3.16,2.15)
  for(const x of [-2.35,1.90]){
   for(const s of sides){
    const a=x+s*.61
    for(const z of [.46,1.44]){
     cyl(p,'teal',a,.41,z,.047,.82)
     cyl(p,'steel',a,.045,z,.13,.087)
     cyl(p,'brass',a,.85,z,.065,.07)
    }
    bar(p,'oak',[a,.81,.46],[a,.81,1.44],.041)
    box(p,'steel',a,.074,-.71,.052,.05,2.68)
    for(const z of [-1.95,-1.42,-.93,-.45,.13])cyl(p,'brass',a,.107,z,.026,.022)
   }
  }
  break
 case '19':
  paving(p,.15,2.07,6.85,1.03,.53,'concrete')
  for(const z of [1.52,2.62])for(let j=0;j<8;j++)box(p,'linen',-2.83+j*.85,.048,z,.836,.09,.11)
  if(!l2)for(const x of [-1.52,1.52])paving(p,x,1.01,1.09,1.03,.56,'concrete')
  plinth(q,2.9,2.97,1.22,.99,.088)
  break
 case '20':
  for(const x of [-3.97,-2.43,-.89,.65,2.19,3.73]){
   box(p,'rubber',x,-.034,.073,.24,.41,.17,.048)
   box(p,'steel',x,.083,.135,.27,.075,.12)
   box(p,'linen',x,.033,1.48,1.49,.065,.12)
  }
  for(const x of [2.12,3.43])box(p,'brass',x,.104,2.74,.91,.21,.18,.035)
  paving(p,2.77,2.14,3.01,1.14,.63,'concrete')
  break
 case '21':
  plinth(p,-2.38,2.86,1.04,.74,.133)
  box(p,'steel',-2.38,1.104,2.86,.98,.053,.66,.018)
  for(const x of [-2.58,-2.23])cyl(p,'marine',x,1.136,2.86,.143,.02)
  pipe(p,'rubber',[[-2.82,.67,2.86],[-3.12,.64,2.86],[-3.21,.15,2.86],[-3.27,.055,2.11]],.037)
  break
 case '22':
  plinth(q,2.89,2.96,1.49,.94,.124)
  for(const x of [2.24,3.54]){
   box(q,'teal',x,1.129,2.96,.055,.138,.86)
   bar(q,'steel',[x,1.18,2.54],[x,1.18,3.37],.029)
  }
  break
 case '24':
  plinth(q,2.85,2.91,1.34,.94,.128)
  box(q,'teal',2.85,.384,2.91,.87,.659,.51,.035)
  for(const x of [2.36,3.34])box(q,'steel',x,.817,2.91,.055,.04,.58)
  for(const z of [2.34,3.5])box(q,'teal',2.85,.015,z,1.62,.009,.079)
  break
 case '26':
  for(const x of l2?[-1.52,1.52]:[-1.52]){
   for(let j=0;j<7;j++){
    const a=j*.93,dx=Math.cos(a),dz=Math.sin(a)
    bar(p,'wood',[x,1.16,-1.15],[x+dx*.83,1.84,-1.26+dz*.51],.043)
    oval(p,j%3?'leaf':'sage',x+dx*.84,1.86+.15*dz,-1.26+dz*.53,.34,.24,.275)
   }
  }
  for(const s of sides)plinth(q,2.88+s*.832,2.81,.27,.27,.207)
  deck(q,2.88,3.04,1.44,.92,.072)
  break
 case '28':
  wall(p,0,-3.03,6.55,1.04)
  for(const x of [-1.52,1.52]){
   panes(p,x,1.84,-3.02,2.93,1.49)
   for(const s of sides){
    const a=x+s*.99
    box(p,'teal',a,1.06,.23,.077,2.12,.08)
    for(const z of [-1.94,.23])plinth(p,a,z,.23,.25,.18)
    bar(p,'steel',[a,2.54,-1.94],[a,2.6,-3.02],.035)
   }
   box(p,'teal',x,2.14,.23,2.06,.086,.091)
  }
  box(p,'wood',0,2.62,-3.02,6.48,.12,.16)
  paving(p,0,1.45,6.57,1.39,.49,'#b5b6a6')
  paving(p,0,-.81,.79,3.02,.41,'#b5b6a6')
  drain(p,0,2.19,6.57)
  break
 case '29':
  paving(p,0,1.09,6.4,1.72,.59,'#bdb7a5')
  drain(p,0,.26,6.45)
  for(const s of sides){
   planting(p,s*2.23,-2.12,2.23,5,.66)
   box(p,'teal',s*1.76,.096,-.82,2.82,.187,.062)
   box(p,'wood',.1+s*.526,.36,.77,.069,.72,.78)
   bar(p,'oak',[.1+s*.526,.77,.36],[.1+s*.526,.77,1.16],.043)
   plinth(p,.1+s*.517,.43,.19,.21,.18)
  }
  for(let j=0;j<5;j++)box(p,'concrete',.10,.019,2.09+j*.36,1.05,.04,.328)
  break
 case '30':
  for(const x of [-4.4,4.4]){
   box(p,'teal',x,1.43,1,.11,2.86,.103)
   plinth(p,x,1,.29,.28,.21)
  }
  break
 case '32':{
  for(const [y,r,m,t] of [[.14,2.55,'teal',.095],[.21,2.56,'brass',.034],[2.485,2.61,'teal',.064]]){
   ring(p,m,0,y,-1.18,r,t).rotation.x=Math.PI/2
  }
  for(const s of sides)fence(p,s*1.88,2.27,1.01)
  const stall=group(p,3.38,0,1.65)
  drawers(stall,0,0,1.32,.81)
  for(const x of [-.63,.63])box(stall,'teal',x,1.45,0,.088,1.32,.088)
  for(let i=0;i<8;i++)box(stall,i%2?'porcelain':'teal',-.742+i*.212,2.1,0,.21,.115,1.07).rotation.x=.14
  box(stall,'wood',0,1.97,.53,1.71,.15,.079)
  break}
 case '33':
  for(const x of [-1.62,1.62]){
   plinth(p,x,-3.91,.31,.32,.15)
   box(p,'teal',x,1.22,-3.91,.128,2.44,.141)
   bar(p,'steel',[x,1.75,-3.91],[x,2.28,-3.15],.042)
  }
  box(p,'teal',0,2.42,-3.91,3.49,.16,.21)
  for(let j=0;j<9;j++)box(p,'linen',-1.56+j*.39,2.37,-3.53,.381,.085,1.14).rotation.x=.125
  box(p,'wood',0,2.26,-2.96,3.57,.121,.091)
  break
 case '35':
  deck(p,-.18,1.58,2.73,.795,.075)
  for(const x of [-1.42,-.1,1.07])for(const z of [1.31,1.86])box(p,'teal',x,.029,z,.147,.058,.147)
  fence(p,-.1,2.06,2.45)
  planting(p,-.18,2.51,2.66,6,.72)
  deck(p,2.19,1.48,1.96,.93,.101)
  for(const x of [1.29,3.08]){
   cyl(p,'wood',x,.342,1.76,.071,.69)
   cyl(p,'teal',x,.69,1.76,.096,.073)
   bar(p,'linen',[x,.61,1.76],[x,.48,.6],.033)
   cyl(p,'wood',x,.25,.6,.069,.51)
  }
  for(let i=0;i<10;i++){
   box(p,'concrete',-4.68+i*1.04,-.124,-3.53,1.02,.35,.34)
   box(p,'linen',-4.68+i*1.04,.06,-3.53,1.018,.069,.39)
  }
  for(const x of [-.98,.02,1.11])for(const z of [-3.43,-2.08]){
   box(p,'teal',x,.65,z,.31,.19,.31)
   bar(p,'steel',[x,.39,z],[x,.78,z+(z< -3?.32:-.32)],.033)
  }
  break
 case '37':
  paving(p,0,.31,8.22,6.89,.396,'#ccd3c8')
  sideWall(p,1,.18,5.85,2.28)
  for(const x of [-1.52,1.52])drain(p,x,.34,1.86)
  box(q,'teal',2.85,.71,3.52,1.88,1.42,.436,.025)
  box(q,'steel',2.85,1.414,3.33,1.94,.087,.85,.018)
  for(const x of [2.53,3.17]){
   box(q,'teal',x,.281,3.127,.60,.443,.053,.016)
   box(q,'linen',x,.28,3.087,.536,.38,.039)
   box(q,'steel',x,.39,3.057,.19,.029,.036)
   bar(q,'steel',[x,1.02,3.14],[x,1.02,3.51],.064)
  }
  for(const s of sides)box(q,'teal',2.85+s*.898,.69,3.18,.083,1.38,.39)
  break
 case '38':
  paving(p,0,1.998,8.14,3.49,.55,'#cfbfaa')
  sideWall(p,-1,1.68,3.66,1.32)
  planting(p,3.34,2.96,1.35,3,.66)
  for(const s of sides){
   const x=s*3.07
   box(p,'teal',x,1.38,-.106,.143,2.76,.15)
   box(p,'glass',x-s*.407,1.37,-.11,.74,2.62,.06)
   box(p,'steel',x-s*.80,1.34,-.11,.055,2.69,.062)
   box(p,'teal',x,.47,-1.3,.128,.94,2.29)
   box(p,'oak',x,.97,-1.3,.155,.077,2.32)
  }
  for(const z of [-.108,-.034,.04])box(p,'steel',0,.164,z,6.22,.079,.062)
  box(p,'wood',0,2.74,-.11,6.31,.148,.19)
  box(p,'oak',0,.057,.13,6.24,.117,.19)
  drawers(q,1.31,3.01,.98,.68)
  break
 case '39':
  for(const x of [-1.45,1.45]){
   for(const s of sides)box(p,'porcelain',x+s*1.155,1.014,-.105,.135,2.03,.066)
   box(p,'porcelain',x,2.049,-.147,2.49,.113,.193)
   box(p,'teal',x,.51,-.078,2.42,.131,.153)
  }
  break
 case '40':{
  paving(p,0,1.74,8.23,4.07,.625,'#c1b9a5')
  sideWall(p,1,-.65,3.92,1.96)
  const sink=group(p,3.62,0,-.05);sink.rotation.y=-Math.PI/2
  drawers(sink,0,0,2.57,.685)
  box(sink,'steel',-.52,.755,0,.85,.083,.55,.04)
  box(sink,'teal',-.52,.799,0,.69,.016,.42,.007)
  pipe(sink,'steel',[[-.56,.77,-.267],[-.56,1.14,-.267],[-.56,1.14,.033],[-.56,1.01,.033]],.032)
  for(const x of [.29,.69,1.06]){
   cyl(sink,'linen',x,.884,0,.134,.315)
   cyl(sink,'wood',x,1.053,0,.145,.045)
  }
  box(q,'teal',2.88,.012,2.64,1.79,.025,1.82,.012)
  for(const x of [2.08,3.68])box(q,'oak',x,.048,2.79,.073,.089,1.41)
  drawers(q,1.30,2.95,1.12,.49)
  break}
 case '42':
  box(q,'steel',2.80,1.394,3.12,1.51,.084,.23,.013)
  for(const x of [2.12,3.48])plinth(q,x,3.12,.254,.33,.18)
  box(q,'teal',2.80,.057,3.12,1.64,.091,.30)
  break
 case '43':
  for(const x of [-1.52,1.52]){
   for(const dx of [-.79,.79])for(const z of [-2.36,-.14]){
    box(p,'linen',x+dx,1.835,z,.19,.065,.21,.016)
    box(p,'brass',x+dx,1.69,z,.145,.088,.16)
   }
   drain(p,x,1.12,1.73)
  }
  break
 case '44':
  paving(p,0,2.31,8.25,2.96,.72,'#c7bba7')
  for(const s of sides){
   const end=sideWall(p,s,-.93,4.44,2.05)
   panes(end,0,1.41,.096,3.78,.93)
   const x=s*1.52
   for(const dx of [-.77,.77]){
    plinth(p,x+dx,.81,.27,.29,.16)
    box(p,'teal',x+dx,.88,.81,.12,1.73,.13)
    for(const z of [-2.17,-1.23,-.28,.64]){
     box(p,'iron',x+dx,.071,z,.30,.12,.22)
     cyl(p,'brass',x+dx*1.107,.144,z,.031,.037)
    }
   }
   box(p,'oak',x,1.796,.81,1.74,.136,.19)
   for(const z of [1.05,1.26])box(p,'wood',x,.022,z,1.56,.024,.073)
  }
  break
 case '45':
  storage(p,3.54,-1.69,1.07,1.71)
  box(p,'teal',3.14,2.64,-2.69,1.57,.154,.34)
  box(p,'teal',3.85,1.30,-2.69,.128,2.60,.163)
  wall(p,.86,-3.08,5.63,3.03)
  for(const x of [-1.52,1.52]){
   box(p,'marine',x,1.26,-2.88,1.72,2.51,.16)
   for(let j=0;j<12;j++)box(p,'steel',x,.114+j*.191,-2.77,1.51,.177,.09,.01)
   for(const dx of [-.79,.79]){
    box(p,'teal',x+dx,1.31,-2.62,.131,2.62,.153)
    bar(p,'iron',[x+dx,2.52,-2.67],[x+dx*.84,2.52,-1.11],.06)
   }
   box(p,'wood',x,2.64,-2.69,1.86,.154,.34)
  }
  sideWall(p,-1,-1.63,2.93,2.34)
  paving(p,0,2.08,8.22,3.39,.98,'#a6aca3')
  doors(q,2.83,2.53,1.21,.63)
  break
 case '46':{
  const back=group(p,0,0,3.64);back.rotation.y=Math.PI
  wall(back,0,0,8.91,2.61)
  panes(back,-1.9,1.73,.096,3.72,1.26)
  panel(back,1.86,1.61,.11,2.75)
  drawers(back,2.05,.58,2.82,.84)
  drawers(back,-2.46,.58,2.23,.84)
  const side=group(p,-4.36,0,.56);side.rotation.y=Math.PI/2
  wall(side,0,0,6.19,1.66)
  for(const x of [-1.65,-.98,-.31])box(p,'teal',x,.68,-1.257,.563,.094,.043)
  box(p,'steel',.63,.649,1.871,.861,.09,.042)
  break}
 case '47':
  paving(p,0,1.98,8.11,3.61,.88,'#9ca79f')
  wall(p,-.99,-3.053,5.49,2.64)
  panel(p,-1.04,1.715,-2.91,3.07)
  drawers(p,-3.14,-1.92,1.29,.93)
  sideWall(p,-1,-1.12,3.85,2.18)
  for(const x of [-2.38,2.38])for(const z of [-1.7,-.37])cyl(p,'rubber',x,.128,z,.17,.255)
  for(let i=0;i<=24;i++)box(p,'brass',-1.68+i*.14,.719,-.106,.017,.074,i%4?.055:.11)
  doors(q,2.83,2.58,1.24,.732)
  break
 case '48':
  for(const [a,b] of [[[-3,1.67,-1.14],[-1.3,.92,-.80]],[[-1.3,.92,-.80],[.28,.54,-1.33]]]){
   for(const s of sides){
    const pt=(u,h)=>a.map((v,i)=>v+(b[i]-v)*u+(i===2?s*.24:i===1?h:0))
    bar(p,'teal',pt(0,0),pt(1,0),.049)
    for(let i=0;i<6;i++)bar(p,'steel',pt(i/6,i%2?-.284:0),pt((i+1)/6,i%2?0:-.284),.029)
    bar(p,'teal',pt(0,-.284),pt(1,-.284),.046)
   }
  }
  deck(p,2.63,.61,1.92,.65,.237)
  for(const x of [1.83,3.42])box(p,'marine',x,.08,.61,.16,.159,.63)
  break
 case '49':
  doors(q,2.85,2.507,1.49,.65)
  for(const x of [2.56,3.14]){
   ring(q,'steel',x,.78,2.96,.205,.024).rotation.x=Math.PI/2
   box(q,'teal',x,.756,2.576,.56,.059,.053)
  }
  break
 case '50':
  for(const x of [-3.31,0,3.31]){
   box(p,'oak',x,.84,-2.466,3,.133,.078,.018)
   for(const dx of [-1.27,1.27])box(p,'teal',x+dx,.25,-2.63,.154,.5,.155)
  }
  for(const [x,y,z] of [[-3.59,1.61,-.2],[-.922,1.21,-.2],[.88,1.21,-.2]]){
   box(p,'teal',x,y-.117,z,.119,.133,.49)
   bar(p,'steel',[x,0,z],[x,y-.148,z],.045)
   plinth(p,x,z,.264,.39,.075)
  }
  break
 case '51':
  plinth(q,2.86,2.98,1.32,.99,.159)
  doors(q,2.86,2.52,1.206,.788)
  for(const x of [2.261,3.459])box(q,'steel',x,.866,2.98,.059,.125,.92,.012)
  bar(q,'teal',[3.47,.77,3.34],[4.12,.77,3.34],.051)
  box(q,'teal',4.12,.387,3.34,.085,.774,.097)
  plinth(q,4.12,3.34,.232,.245,.092)
  break
 case '52':
  for(const x of [.11,.35,.59])ring(p,'steel',x,.786,1.82,.092,.012).rotation.x=Math.PI/2
  for(const z of [1.54,2.10])box(p,'linen',.35,.696,z,.856,.049,.034,.008)
  for(const x of [-3.75,-3.46,-3.17,-2.88])ring(p,'steel',x,.708,-3.62,.113,.015).rotation.x=Math.PI/2
  box(p,'teal',-2.70,.59,-3.086,2.73,.119,.047)
  break
 // MORE
 }
}
