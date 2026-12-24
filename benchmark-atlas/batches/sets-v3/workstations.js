import {box,cyl,bar,oval,crate,bench,pot,ring} from '../../assets/kit'
import {stations} from './geography'
// Build the structure that separates a work position from the observation aisle.
export function station(p,k){
 const [,a]=stations[k],x=a[0],z=a[1]-(['crop','domino','crate','parcel'].includes(k)?.91:1.36)
 const plank=(m,dx,y,dz,w,h,d)=>box(p,m,x+dx,y,z+dz,w,h,d)
 const wheel=(dx,y,dz,r)=>{const g=ring(p,'brass',x+dx,y,z+dz,r,.045);for(const s of [-1,1])bar(p,'iron',[x+dx-s*r,y-r,z+dz],[x+dx+s*r,y+r,z+dz],.025);return g}
 const panel=(m,w,h)=>plank(m,0,h/2,0,w,h,.20)
 switch(k){
 case 'forklift':for(let i=0;i<3;i++)for(let j=0;j<3;j++)crate(p,x+(i-1)*.69,.57*j,z,.69);break
 case 'rack':panel('wood',2.1,2.16);for(let i=0;i<4;i++){plank('steel',-.62+i*.40,1.26,.15,.04,1.2,.06);bar(p,'brass',[x-.61+i*.4,1.0,z+.2],[x-.61+i*.4,.85,z+.38],.055)}plank('teal',0,.67,.25,1.9,.10,.5);break
 case 'lift':panel('concrete',2.35,2.23);for(const dx of [-.58,.58]){cyl(p,'iron',x+dx,.79,z+.36,.22,1.55);cyl(p,'steel',x+dx,1.64,z+.36,.105,.32)}wheel(0,1.16,.23,.27);break
 case 'parcel':{
 // An opaque continuation of the transport tunnel, with an open discharge mouth.
 const cx=1.15,cz=.10;box(p,'teal',cx,1.14,cz,2.06,1.21,.18)
 for(const s of [-1,1])box(p,'steel',cx+s, .72,cz,.12,1.44,.66)
 for(let n=0;n<5;n++)box(p,'rubber',cx-.71+n*.29,1.47,cz+.16,.18,.46,.13)
 // Rear guard of the drive housing, with two external selector levers.
 panel('teal',2.85,1.96);for(const s of [-1,1]){plank('iron',s*1.36,1.0,.26,.10,1.94,.56);bar(p,'brass',[x+s*.48,.88,z+.16],[x+s*.48,1.24,z+.38],.048)}
 plank('marine',-.92,.50,.15,.28,1,.32);bar(p,'brass',[x-.92,.95,z+.15],[x-.7,1.24,z+.30],.05);break}
 case 'traffic':panel('clay',2.65,2.60);plank('clay',-1.27,1.30,-.68,.14,2.6,1.44);for(let i=0;i<5;i++)plank('linen',-.90+i*.45,2.42,.26,.42,.13,.55);plank('lake',-.35,1.48,.12,1.34,.88,.05);break
 case 'walkway':for(let j=0;j<8;j++)plank('concrete',-.99+j*.27,.14*(j+1),-.30,.28,.28*(j+1),1.25)
 bar(p,'steel',[x-1.05,.87,z+.27],[x+1,2.87,z+.27],.06);break
 case 'crate':panel('concrete',2.35,1.90);for(const s of [-1,1])plank('concrete',s*.79,.83,.19,.33,1.66,.63)
 cyl(p,'teal',x,.34,z+.49,.30,.66);wheel(.04,.87,.45,.33);break
 case 'ferry':panel('oak',2.16,1.42);plank('teal',0,2.21,0,2.55,.21,1.38);for(const dx of [-1,1])plank('wood',dx,1.1,.24,.12,2.2,.12)
 plank('oak',0,1.34,.24,2.35,.12,.52);plank('milk',-.6,1.68,.18,.35,.43,.04);break
 case 'transfer':plank('marine',0,.94,0,2.2,1.88,1);for(let n=0;n<9;n++)plank('steel',-.95+.23*n,.94,.52,.055,1.75,.05)
 wheel(.55,1.13,.60,.22);break
 case 'crop':plank('wood',0,1.01,0,2.46,2.02,.34)
 for(let j=0;j<3;j++){plank('oak',0,.44+j*.42,.32,1.85,.07,.47);for(const dx of [-.54,0,.54])pot(p,x+dx,.48+j*.42,z+.32,.38)}break
 case 'carousel':panel('linen',1.67,1.46);for(const dx of [-.80,.8])plank('clay',dx,1.11,0,.12,2.22,.26)
 cyl(p,'clay',x,2.34,z,1.35,.42,.18);plank('oak',0,1.14,.27,1.85,.12,.55);break
 case 'bottle':for(let i=0;i<5;i++)oval(p,i%2?'concrete':'iron',x-.92+i*.43,.60+.12*Math.sin(i),z,.50,.85+.20*Math.sin(i),.52)
 for(const dx of [-.6,.64])pot(p,x+dx,0,z+.53,.76);break
 case 'curtain':panel('linen',2.05,2.36);plank('oak',.94,1.18,.18,.12,2.36,.22);plank('oak',-.22,.78,.34,1.4,.10,.61)
 cyl(p,'porcelain',x-.55,.97,z+.35,.14,.26);break
 case 'domino':plank('iron',0,1.38,0,2.35,1.29,.10);for(const dx of [-.90,.90])plank('steel',dx,.82,0,.07,1.64,.10)
 plank('oak',0,.73,.21,2.05,.15,.65)
 for(let j=0;j<6;j++)plank(j%2?'porcelain':'orange',-.64+j*.22,1.0,.23,.10,.40,.26)
 break
 case 'tracer':panel('porcelain',2.03,1.95);for(let j=0;j<3;j++){cyl(p,'glass',x-.62+j*.51,1.13,z+.28,.16,.87);cyl(p,j%2?'orange':'lake',x-.62+j*.51,.84,z+.28,.135,.31)}
 plank('steel',0,.63,.29,1.90,.09,.49);break
 }
}
