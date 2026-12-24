import {enabled} from '../../style-review/range'
import {group,box,cyl,bar,oval,crate,vessel} from './fittings'
import {clamp,phase} from './tasks'
// Journal-derived apparatus responses. Rewinding recomputes each fitting from the prefix.
export function mechanisms(scene,w,ports,plan){
 const kind=w.family,pairs=ports.map(([x,y,z],i)=>{
  const g=group(scene,x,y,z)
  if(kind==='pinball'||kind==='coaster'){
   box(g,'teal',0,-.06,0,.55,.11,.58,.02);for(const d of [-1,1])box(g,'oak',0,.032,d*.28,.54,.14,.048,.014)
   box(g,'rubber',.25,.06,0,.055,.19,.55)
  }else if(kind==='milk'){
   g.position.set(x,.70,-.395);bar(g,'iron',[-.09,0,0],[.09,0,0],.035)
  }else if(kind==='lift'){
   box(g,'iron',0,0,0,.15,.26,.07,.02);oval(g,'brass',0,0,.05,.042,.042,.015);g.position.set(x+.75,1.04,-.60)
  }else if(kind==='press'||kind==='power'){crate(g,0,0,0,kind==='press'?.31:.49);g.position.set(x,.87,z)}
  else if(kind==='feeder'||kind==='fluid'){
   vessel(g,0,0,0,.16,.22,kind==='fluid'?'glass':'porcelain')
   const contents=cyl(g,kind==='fluid'?'water':'card',0,.17,0,.135,.04);g.userData.contents=contents
  }else if(kind==='orchard'||kind==='laundry'){
   if(kind==='laundry')box(g,'linen',0,.05,0,.43,.09,.27,.021)
   else for(const dx of [-.10,.11])oval(g,'orange',dx,.10,0,.095,.105,.095)
  }else if(kind==='gear'||kind==='pendulum'){
   cyl(g,'steel',0,.04,0,.055,.31).rotation.x=Math.PI/2;box(g,'orange',0,.04,.15,.15,.08,.08,.015)
   if(kind==='pendulum'&&enabled(w.site)){
    box(g,'teal',0,-.012,.06,.31,.10,.21,.018)
    box(g,'porcelain',0,.061,.12,.21,.07,.09,.011)
    for(const d of [-1,1])cyl(g,'rubber',d*.092,-.057,.03,.041,.054).rotation.z=Math.PI/2
   }
  }else if(kind==='queue'){
   box(g,'brass',0,.12,0,.78,.18,.09);g.position.y-=.09
  }
  return g
 })
 let shower
 if(kind==='laundry'){
  shower=group(scene,0,2.0,-.83)
  for(let j=0;j<22;j++){const x=(j%11-5)*.49,z=Math.floor(j/11)*.46;bar(shower,'lake',[x,.17,z],[x-.04,-.13,z],.014)}
 }
 return (t,state,record,pose)=>{
  const active=record?.a||'',f=record?clamp((t-record.before.t)/(record.after.t-record.before.t)):0
  for(let i=0;i<pairs.length;i++){
   const g=pairs[i],event=state.events.find(e=>e.lane===i&&e.ok),since=event?clamp(t-event.end):0
   const placing=active===['left','right'][i]||active==='nozzle'+i
   const travel=event?1:placing?clamp((f-.55)/.45):0
   switch(kind){
   case 'pinball':case 'coaster':
    g.visible=!!event||placing;g.position.fromArray(ports[i]);g.position.x+=.67*(1-travel)
    if(enabled(w.site)&&event&&(active==='deliver'||state.status==='success')){
     const u=active==='deliver'?clamp(f/.18):1
     for(let j=0;j<3;j++)g.position.setComponent(j,ports[i][j]+(pose.tip[j]-ports[i][j])*u)
    }
    break
   case 'milk':g.rotation.z=-1.1*travel;break
   case 'lift':g.position.z=-.60-.040*travel;break
   case 'press':g.position.x=ports[i][0]-.37+travel*.74;break
   case 'power':g.visible=!enabled(w.site);g.position.y=.44+since*.89;break
   case 'feeder':case 'fluid':g.visible=!enabled(w.site)&&(!!event||placing&&f>.6);g.position.set(ports[i][0],kind==='feeder'?.09:.81,ports[i][2]);g.userData.contents.visible=!!event;break
   case 'gear':case 'pendulum':g.visible=!!event||placing&&f>.56;g.position.z=ports[i][2]+.25-.21*travel;break
   case 'queue':g.rotation.z=-1.26*travel;break
   case 'orchard':case 'laundry':{
    const deposited=state.status==='success'||state.events.length>1||active==='deliver'&&f>.88
    g.visible=!enabled(w.site)&&!!event&&deposited;g.position.fromArray(plan.point([2.66+i*.33,kind==='ice'?.99:kind==='orchard'?.37:.39,2.96]));break}
   }
  }
  if(shower){shower.visible=t>8.7;shower.position.y=2.18-(t*2%1)*.62}
 }
}
