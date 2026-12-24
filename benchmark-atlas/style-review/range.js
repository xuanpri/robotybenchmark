import {refit,revised,framing} from './layout/refit'
import {furnish} from './palette/places'
import sites from './sites.json'
import {group,box,cyl,bar,oval,ring,crate,pot,bench,pipe} from '../assets/kit'
export const enabled=id=>sites.includes(id.slice(0,2))||revised(id)&&['06','11'].includes(id.slice(0,2))
export function galleryView(id,original){
 if(revised(id)&&framing[id.slice(0,2)])return framing[id.slice(0,2)]
 if(enabled(id)&&id.startsWith('50-'))return [[2.85,6.5,5.25],[.65,1.05,.42],50]
 return original
}
// Each assembly occupies a defined working or service area of its own site.
function cabinet(p,x,z,w,h){
 box(p,'teal',x,h/2,z,w,h,.52,.04)
 for(const d of [-1,1]){
  box(p,'linen',x+d*w*.24,h*.52,z+.27,w*.46,h*.84,.04,.018)
  bar(p,'steel',[x+d*.10,h*.46,z+.31],[x+d*.10,h*.61,z+.31],.021)
 }
}
function wallBay(p,x,z,width,height,face='porcelain'){
 box(p,'teal',x,height/2,z,width,height,.15)
 for(const d of [-1,1])box(p,'iron',x+d*(width/2-.05),height/2,z+.076,.10,height,.10)
 box(p,face,x,height*.53,z+.084,width-.24,height*.75,.046)
 box(p,'wood',x,.13,z+.13,width-.1,.15,.12,.014)
}
function manifold(p,x,z){
 cabinet(p,x,z,1.04,1.13)
 for(let i=0;i<3;i++){
  const a=x-.31+i*.31
  pipe(p,'steel',[[a,.92,z],[a,1.36,z],[a+.12,1.44,z-.1],[a+.12,1.44,z-.45]],.046)
  ring(p,'brass',a,1.20,z,.064,.017).rotation.x=Math.PI/2
 }
}
function rack(p,x,z,w,h){
 for(const dx of [-w/2,w/2])for(const dz of [-.26,.26])box(p,'teal',x+dx,h/2,z+dz,.07,h,.07)
 for(const level of [.24,.57,.90])box(p,'oak',x,h*level,z,w+.12,.08,.64,.018)
}
export function decorate(p,id){
 if(['06','11','21','50'].includes(id.slice(0,2)))refit(p,id)
 furnish(p,id)
 switch(id.slice(0,2)){
 case '22':
  manifold(p,-2.93,-2.05)
  bar(p,'steel',[-2.93,.28,-2.1],[1.85,.28,-2.1],.066)
  break
 case '23':
  for(const x of [-1.55,1.55]){
   for(let row=0;row<3;row++)for(let i=0;i<4;i++)box(p,row%2?'clay':'wood',x+(i-1.5)*.37,1.26+row*.18,-1.87,.36,.17,.14)
   box(p,'iron',x,1.84,-1.83,1.70,.16,.67,.04)
   cyl(p,'iron',x,2.19,-1.99,.19,.63)
   ring(p,'steel',x,2.36,-1.99,.19,.025).rotation.x=Math.PI/2
  }
  break
 case '24':
  cabinet(p,-2.94,-2.15,1.24,1.52)
  pipe(p,'marine',[[-2.94,.32,-2.15],[-2.31,.13,-2.15],[-1.61,.13,-1.54]],.061)
  break
 case '25':
  rack(p,-2.82,-2.20,1.21,1.44)
  for(const x of [-3.14,-2.82,-2.50])cyl(p,'steel',x,.94,-2.20,.12,.16)
  break
 case '26':
  for(const x of [-3.16,-.37,2.64])box(p,'wood',x,1.09,-2.32,.13,2.18,.13)
  for(const h of [.84,1.46,2.09])bar(p,'steel',[-3.16,h,-2.32],[2.64,h,-2.32],.022)
  box(p,'oak',.15,.16,-2.44,.79,.32,.49,.025)
  break
 case '27':
  manifold(p,-3.16,-2.45)
  bar(p,'teal',[-3.16,.29,-2.57],[.75,.29,-2.57],.056)
  break
 case '28':
  for(const x of [-1.52,1.52]){
   box(p,'teal',x,.56,.10,.095,1.11,.10)
   box(p,'iron',x,.035,.10,.28,.07,.23,.02)
   bar(p,'steel',[x,.87,.09],[x,1.01,.04],.048)
  }
  break
 case '29':
  box(p,'concrete',0,-.048,-3.46,6.87,.095,2.10,.025)
  for(const x of [-.78,.78]){
   box(p,'oak',x,.048,-3.01,1.01,.092,1.26,.024)
   for(const dx of [-.66,.66])box(p,'wood',x+dx,.36,-3.65,.07,.72,.09)
   bar(p,'wood',[x-.66,.57,-3.65],[x+.66,.57,-3.65],.046)
  }
  for(const x of [-2.52,2.51])pot(p,x,0,-3.74,.99)
  manifold(p,2.94,-2.59)
  for(const x of [-1.52,1.52])bar(p,'teal',[x,.16,-2.61],[x,.16,-.94],.042)
  bar(p,'teal',[-1.55,.16,-2.61],[2.96,.16,-2.61],.052)
  break
 case '30':
  rack(p,-3.31,-2.88,1.10,1.24)
  for(const dx of [-.29,.29])crate(p,-3.31+dx,.75,-2.88,.34)
  break
 case '32':
  for(const x of [-2.99,-2.28]){
   cyl(p,'teal',x,.43,1.56,.069,.86)
   cyl(p,'brass',x,.87,1.56,.090,.06)
  }
  bar(p,'wood',[-2.99,.75,1.56],[-2.28,.75,1.56],.055)
  break
 case '33':
  box(p,'concrete',0,-.048,-3.46,6.87,.095,2.10,.025)
  for(const x of [-.78,.78]){
   for(const dx of [-.47,.47])box(p,'teal',x+dx,.033,-2.94,.081,.065,1.43,.017)
   box(p,'rubber',x,.10,-3.61,.89,.20,.13,.025)
  }
  wallBay(p,1.83,-4.17,1.90,1.55,'wood')
  for(const x of [-1.52,1.52]){
   box(p,'teal',x,.043,-1.75,.57,.086,.55,.029)
   for(const dx of [-.18,.18])for(const dz of [-.19,.19])cyl(p,'brass',x+dx,.093,-1.75+dz,.037,.024,.037,6)
  }
  bench(p,-2.88,-2.60,1.42,'wood',.67)
  break
 case '34':
  box(p,'teal',-.12,1.52,-2.23,5.67,.71,.14,.046)
  for(const x of [-2.35,-1.54,-.73,.08,.89,1.7]){
   ring(p,'brass',x,1.57,-2.13,.15,.031)
   cyl(p,'porcelain',x,1.57,-2.13,.09,.06).rotation.x=Math.PI/2
  }
  break
 case '35':
  for(const z of [-2.36,-1.65,-.94]){cyl(p,'wood',-3.14,.30,z,.105,.60);ring(p,'iron',-3.14,.49,z,.11,.028).rotation.x=Math.PI/2}
  break
 case '37':
  wallBay(p,-2.51,-3.13,2.79,1.98)
  for(let j=0;j<6;j++)for(let k=0;k<3;k++)box(p,(j+k)%5?'porcelain':'sage',-3.58+j*.43,.47+k*.38,-3.00,.412,.363,.038)
  for(const h of [.32,.59]){
   bar(p,'steel',[-3.68,h,-2.52],[2.59,h,-2.52],.048)
   for(const x of [-2.85,-.74,1.45])box(p,'teal',x,h,-2.54,.085,.14,.20)
  }
  manifold(p,-3.39,-2.18)
  break
 case '38':
  for(const x of [-3.35,3.28])box(p,'teal',x,.92,-2.78,.11,1.84,.11)
  for(let j=0;j<13;j++)box(p,'porcelain',-3.08+j*.51,.88,-2.78,.49,1.63,.084,.013)
  box(p,'wood',-.03,1.76,-2.78,6.74,.09,.16)
  break
 case '39':
  for(const z of [-2.4,-1.72])box(p,'wood',-3.0,.27,z,.72,.54,.47,.028)
  break
 case '40':
  wallBay(p,2.57,-2.95,2.44,1.91,'linen')
  for(const x of [2.55,3.08]){
   oval(p,'linen',x,.37,-1.91,.23,.36,.22)
   cyl(p,'wood',x,.74,-1.91,.077,.094)
  }
  rack(p,2.86,-2.19,1.22,1.53)
  for(const x of [2.55,2.91,3.23]){cyl(p,'porcelain',x,.48,-2.19,.13,.15);cyl(p,'oak',x,.57,-2.19,.14,.04)}
  break
 case '42':
  box(p,'concrete',0,-.036,-3.83,6.85,.072,2.03,.021)
  for(const x of [-1.52,1.52]){
   for(const dx of [-.83,.83])box(p,'teal',x+dx,1.01,-3.47,.15,2.02,.28,.025)
   box(p,'teal',x,2.03,-3.47,1.81,.16,.29,.024)
   box(p,'lit',x,1.99,-3.30,.46,.065,.041)
   box(p,'porcelain',x,.032,-3.65,1.53,.062,.43,.012)
  }
  for(const x of [-1.52,1.52]){
   wallBay(p,x,-5.03,2.61,2.06,'linen')
   bench(p,x,-4.62,1.83,'oak',.48)
   for(const dx of [-.63,.63])bar(p,'teal',[x+dx,.48,-4.91],[x+dx,1.03,-4.91],.04)
   box(p,'wood',x,.91,-4.88,1.82,.20,.07,.02)
   box(p,'teal',x,1.58,-4.93,.74,.22,.08,.026)
   box(p,'lit',x,1.58,-4.87,.56,.081,.042,.012)
  }
  wallBay(p,-3.03,-2.80,1.68,2.43,'concrete')
  for(let j=0;j<8;j++)box(p,'teal',-3.63+j*.17,1.68,-2.65,.084,.46,.07)
  for(const x of [-1.52,1.52]){
   box(p,'teal',x,2.18,-2.49,1.29,.22,.41,.026)
   bar(p,'iron',[x,2.19,-2.54],[0,2.19,-2.54],.112)
  }
  break
 case '43':
  for(const x of [-1.52,1.52]){
   box(p,'concrete',x,.63,-3.93,1.45,.19,1.52,.02)
   for(const d of [-1,1])box(p,'teal',x+d*.696,.81,-3.98,.069,.18,1.45,.012)
  }
  wallBay(p,3.09,-2.97,1.43,2.34,'concrete')
  box(p,'marine',3.09,1.33,-2.78,.66,.21,.08,.035)
  for(const x of [2.89,3.09,3.29])cyl(p,'lit',x,1.33,-2.72,.047,.04).rotation.x=Math.PI/2
  for(const x of [-1.52,1.52])for(const d of [-1,1])bar(p,'steel',[x+d*.68,.10,-.65],[x+d*.68,.68,-2.92],.038)
  break
 case '44':
  box(p,'concrete',0,-.045,-4.24,7.26,.09,2.52,.014)
  for(const x of [-1.52,1.52]){
   for(const dx of [-.50,.50])box(p,'brass',x+dx,.021,-3.98,.062,.04,1.15)
   box(p,'wood',x,.047,-4.49,1.09,.09,.14,.013)
  }
  wallBay(p,0,-5.12,5.95,1.40,'porcelain')
  for(const x of [-1.52,1.52])box(p,'wood',x,.56,-4.98,.85,.31,.063,.017)
  for(const x of [-3.56,0,3.56]){
   box(p,'clay',x,.98,-2.83,.45,1.96,.46,.035)
   box(p,'porcelain',x,1.95,-2.83,.64,.16,.59,.026)
  }
  for(const x of [-1.78,1.78])box(p,'wood',x,2.11,-2.83,3.62,.18,.39,.025)
  for(const x of [-1.52,1.52])for(let j=0;j<6;j++){
   box(p,'iron',x-.55,.086,-2.21+j*.48,.35,.17,.32,.016)
   cyl(p,'brass',x-.55,.16,-2.21+j*.48,.075,.32).rotation.x=Math.PI/2
  }
  break
 case '45':
  wallBay(p,-2.92,-3.05,1.93,2.25,'linen')
  cabinet(p,-3.08,-2.32,1.23,1.64)
  pipe(p,'rubber',[[-3.08,.36,-2.32],[-2.61,.16,-2.32],[-1.53,.16,-1.63]],.069)
  break
 case '46':
  rack(p,2.92,-2.48,.99,1.28)
  for(let j=0;j<5;j++)box(p,'porcelain',2.58+j*.17,.89,-2.47,.093,.23,.18,.012)
  break
 case '47':
  wallBay(p,2.83,-2.93,1.92,1.82)
  rack(p,2.87,-2.45,1.27,1.38)
  for(const x of [2.47,2.79,3.11]){cyl(p,'brass',x,.89,-2.45,.11,.13);ring(p,'iron',x,1.02,-2.45,.058,.013)}
  for(const x of [-.72,.72]){
   box(p,'teal',x,.86,-.12,.22,.16,.09,.019)
   cyl(p,'brass',x,.87,-.18,.051,.06).rotation.x=Math.PI/2
  }
  break
 case '48':
  for(const x of [-3.55,-2.39])for(const z of [-2.73,-2.08])box(p,'teal',x,.77,z,.10,1.54,.10)
  const roof=box(p,'wood',-2.97,1.58,-2.41,1.46,.12,.96,.033);roof.rotation.x=-.13
  box(p,'linen',-2.97,.71,-2.70,1.13,1.36,.08)
  for(const x of [-2.62,-2.14,-1.67]){
   const h=1.79-(x+2.62)*.45
   bar(p,'steel',[x-.22,.05,-1.35],[x+.22,h-.12,-1.35],.038)
   box(p,'concrete',x,.055,-1.35,.60,.11,.41,.024)
  }
  break
 case '49':
  manifold(p,2.99,-2.28)
  for(const x of [-1.52,1.52])box(p,'steel',x,.78,-.46,.53,.042,.41,.018)
  break
 case '51':
  for(const x of [-1.52,1.52]){
   for(const dx of [-.89,.89])box(p,'teal',x+dx,1.12,-2.93,.14,2.24,.17)
   box(p,'wood',x,2.22,-2.93,1.88,.18,.19)
   for(let j=0;j<4;j++)box(p,'linen',x,2.05-j*.105,-2.94,1.63,.099,.091)
  }
  for(const x of [-1.52,1.52]){
   cabinet(p,x,-2.53,.87,.77)
   for(const dx of [-.29,.29])bar(p,'steel',[x+dx,.45,-2.51],[x+dx,.58,-2.04],.043)
  }
  break
 case '52':
  wallBay(p,-2.83,-2.97,2.02,1.87)
  rack(p,-3.13,-2.39,1.12,1.30)
  for(const x of [-3.44,-3.15,-2.86]){cyl(p,'glass',x,.87,-2.39,.095,.18);cyl(p,'teal',x,.98,-2.39,.105,.04)}
  break
 case '21':
  for(const x of [2.58,3.30])for(const z of [.17,.81])box(p,'teal',x,.49,z,.10,.98,.10)
  box(p,'wood',2.94,1.00,.49,.99,.13,.95,.028)
  cyl(p,'iron',2.94,1.07,.49,.31,.08)
  break
 }
}
