import {gpu,v,lens,gateLab} from './gate-camera'
import {patrolLab} from './patrol-camera'
import {studio} from './studio'
import {world,catalog} from './tasks'
const details={
 oven:[[-1.31,1.22,2.10],[-.77,.96,-.24],48,'Oven rack and browning surface','Return from the pass and lift the tray.'],
 conveyor:[[-3.9,2.69,3.7],[-1.13,1.27,.13],39,'Infeed and opaque sorting tunnel','Engage the diverter before the parcel reaches the fork.'],
 train:[[-3.2,2.2,4.7],[-1.6,1.07,-.80],42,'Rolling stock and station throat','Walk to the platform during the approach.'],
 dock:[[3.8,2.89,4.65],[.70,.94,.35],39,'Floating deck and tide staff','Commit to the crossing before the two decks align.'],
 rotary:[[4.42,3.19,4.93],[.29,1.24,.15],36,'Fixture carousel and press heads','Start the press ahead of the alignment event.'],
 green:[[3.75,2.65,5.09],[1.13,1.14,1.35],42,'Gauge, valve and irrigation bed','Close a supply valve inside the moisture band.'],
 wheel:[[3.8,2.75,6.25],[.50,2.14,-.65],44,'Hanging cabins and boarding gate','Enter the queue ahead of the marked cabin.'],
 clean:[[2.74,1.27,4.09],[.21,.42,.30],43,'Cleaning lane under the low table','Move the loaded cart through an unoccupied strip.'],
 fire:[[3.96,3.28,5.42],[.12,.78,-.68],43,'Protected junction and smoke compartments','Select an exit and execute its route.'],
 ball:[[-2.86,2.29,3.23],[-1.03,1.48,-.12],39,'Impact guide and enclosed branch','Place the receiver ahead of the arriving ball.']
}
const jointGoals={
 oven:'Compare both trays and retrieve the first to reach the browning window.',
 conveyor:'Predict parcel order at the fork and engage the available branch.',
 train:'Predict the stop and the points indicator before walking to a platform.',
 dock:'Forecast both tide and deck pitch to choose a level boarding edge.',
 rotary:'Match the indexing fixture and selector spindle to a press head.',
 green:'Compare moisture accumulation in two beds and select the first valve.',
 wheel:'Coordinate the entrance turnstile with the marked cabin at the platform.',
 clean:'Choose a cart lane and clear both cleaning robots during the crossing.',
 fire:'Anticipate the vent opening and commit to an exit before the passage fills.',
 ball:'Predict the impact, choose the exit rail and position the receiver in time.'
}
export function plateArt(id,level,seed){
 const w=world(id,level,seed),r=gpu(1200,750),[eye,target,fov,label,goal]=details[id]
 const close=lens(v(...eye),v(...target),fov);close.aspect=1.6;close.updateProjectionMatrix()
 let detail=false
 const lab=studio(id,level,{render(scene,cam){r.render(scene,detail?close:cam)},dispose(){r.dispose()},forceContextLoss(){r.forceContextLoss()}},w)
 const c=document.createElement('canvas');c.width=2240;c.height=1280
 const ctx=c.getContext('2d');ctx.fillStyle='#f6f4eb';ctx.fillRect(0,0,c.width,c.height)
 const row=catalog.find(r=>r.id===id),t=Math.max(0,w.config.cutoff-2)
 function draw(x,y,width,height,at,mode,closeup=false){
  detail=closeup;lab.draw(w.sample(at),at,mode,w.config.cutoff)
  const cropH=Math.min(750,1200*height/width)
  ctx.drawImage(r.domElement,0,(750-cropH)/2,1200,cropH,x,y,width,height)
 }
 function text(str,x,y,size,font='sans-serif',color='#263e3b'){ctx.font=size+'px '+font;ctx.fillStyle=color;ctx.fillText(str,x,y)}
 text('OUT OF VIEW     /     TASK ATLAS',58,58,24,'monospace');text(String(row.number).padStart(2,'0')+'   /   L'+level,1970,58,26,'monospace')
 ctx.fillStyle='#94a99c';ctx.fillRect(58,83,2124,2)
 text(row.en,54,180,83,'Georgia');text(level===2?jointGoals[id]:goal,61,239,30)
 draw(58,290,1374,859,t,'full')
 draw(1464,290,665,416,t,'full',true);draw(1464,762,665,416,w.config.cutoff,'limited')
 text('A   /   Environment overview',60,1203,27,'monospace')
 text('B   /   '+label,1465,739,23,'sans-serif')
 text('C   /   First decision, limited camera',1465,1212,24,'sans-serif')
 ctx.fillStyle='#a3b3a5';ctx.fillRect(58,1232,2125,2)
 text('CONTROLLED SIMULATION     /     ORIGINAL THREE-DIMENSIONAL GEOMETRY',59,1264,18,'monospace','#536d64')
 lab.dispose();return c.toDataURL('image/png')
}
export function legacyPlate(id){
 const r=gpu(960,540);let s
 if(id==='gate'){s=gateLab(r);s.set(.63,false,.65);s.draw('full')}
 else{s=patrolLab(r);s.set({player:[2,3],robot:{pos:[5,2],heading:'S'}});s.draw('debug')}
 const png=r.domElement.toDataURL();r.dispose();r.forceContextLoss();return png
}
