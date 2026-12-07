import {ArenaRenderer,type Overlays} from '../../view/render'
import {observable} from '../../sim/world'
import type {Config,Point} from '../../sim/config'
import type {Frame} from '../../sim/session'

type Replay={attempts:{config:Config;frames:{full:Frame;limited:Frame}[]}[]}
const W=1600,H=500,bg='#eef2f5',text='#202630'
const opts:Overlays={cones:true,routes:false,range:false,los:false,bounds:false,nodes:false}

function surface(w:number,h:number,cfg:Config){
  const canvas=document.createElement('canvas');canvas.style.cssText=`width:${w}px;height:${h}px;position:fixed;left:-3000px;top:0`
  document.body.append(canvas);return {canvas,view:new ArenaRenderer(canvas,cfg)}
}
function output(){const c=document.createElement('canvas');c.width=W;c.height=H;document.body.style.margin='0';document.body.append(c);return c}
function clear(g:CanvasRenderingContext2D){g.fillStyle=bg;g.fillRect(0,0,W,H)}
function caption(g:CanvasRenderingContext2D,x:number,w:number,name:string){
  g.fillStyle=text;g.font='600 22px sans-serif';g.textAlign='center';g.fillText(name,x+w/2,478);g.textAlign='left'
}
function nearest(frames:{full:Frame}[],fraction:number){return frames[Math.min(frames.length-1,Math.round(fraction*(frames.length-1)))].full}

export function information(scene:Replay,route:Replay){
  const out=output(),g=out.getContext('2d')!,cfg=scene.attempts[0].config,panes=[surface(520,420,cfg),surface(520,420,cfg),surface(520,420,cfg)]
  const truth=scene.attempts[0].frames,journey=route.attempts[0].frames,count=60
  function paint(i:number){
    const u=i/(count-1),robotFrame=nearest(truth,u),playerFrame=nearest(journey,Math.min(1,u*1.12))
    const full:Frame={...robotFrame,player:[...playerFrame.player] as Point,heading:playerFrame.heading,outcome:'active'}
    const limited:Frame={...full,robots:full.robots.filter(r=>observable(full.player,r.position,cfg))}
    const unknown:Frame={...full,robots:[]}
    panes[0].view.render(full,'omniscient',opts)
    // Partially-known means only current line-of-sight dynamics are disclosed.
    // It intentionally has no route, rule, node or hidden-state overlay.
    panes[1].view.render(limited,'limited',opts)
    panes[2].view.render(unknown,'limited',opts)
    clear(g);const labels=['Omniscient','Partially-known','Partially-unknown'],pw=W/3
    for(let j=0;j<3;j++){g.drawImage(panes[j].canvas,j*pw+6,8,pw-12,438);caption(g,j*pw,pw,labels[j])}
    return out.toDataURL('image/png').split(',')[1]
  }
  return {count,paint,canvas:out}
}

function pingpong(t:number,slow=1,pause=0){
  const moving=18,cycle=moving*2+pause*2,q=(t/slow)%cycle
  if(q<moving)return q/moving
  if(q<moving+pause)return 1
  if(q<moving*2+pause)return 1-(q-moving-pause)/moving
  return 0
}
function randomSeries(){let s=0x51a7,z=.45,h=1,out:{z:number;h:number}[]=[];for(let i=0;i<80;i++){s=(Math.imul(s,1664525)+1013904223)>>>0;const a=[-.13,0,.13][s%3];z=Math.max(0,Math.min(1,z+a));if(a)h=a>0?1:-1;out.push({z,h})}return out}
const stochastic=randomSeries()
function state(kind:number,round:number,t:number,a:Point,b:Point){
  let q=0,label='same loop'
  if(kind===0)q=pingpong(t,1,5)
  if(kind===1){const speed=[1,1.7,.72][round],pause=[0,5,2][round];q=pingpong(t,speed,pause);label=['wide · fast','short · slow','wide · pause'][round]}
  if(kind===2){if(round===0){q=pingpong(t,1,7);label='asymmetric pause'}else if(round===1){q=pingpong(t,1,0);if(Math.abs(q-.5)<.12)q=.5;label='mid-route stutter'}else{q=pingpong(t,t%2?1.7:.8,0);label='directional speed'}}
  if(kind===3){const r=stochastic[(round*18+t)%stochastic.length];q=r.z;label='sampled legal action'}
  const p:[number,number]=[a[0]+(b[0]-a[0])*q,a[1]+(b[1]-a[1])*q]
  const prev=kind===3?stochastic[(round*18+Math.max(0,t-1))%stochastic.length].z:pingpong(Math.max(0,t-1),1,kind===0?5:0)
  const heading=Math.atan2((q>=prev?1:-1)*(b[1]-a[1]),(q>=prev?1:-1)*(b[0]-a[0]))
  return {p,heading,label}
}

export function dynamics(scene:Replay){
  const out=output(),g=out.getContext('2d')!,base=scene.attempts[0].config,cfg=structuredClone(base)
  cfg.robotCount=1;cfg.patrols=cfg.patrols.slice(0,1)
  const panes=Array.from({length:4},()=>surface(390,410,cfg)),perRound=24,count=perRound*2
  const names=['Identical loop','Parametric shift','Pattern shift','Pure random']
  const [a,b]=cfg.patrols[0].nodes
  function paint(i:number){
    const round=Math.floor(i/perRound),t=i%perRound;clear(g)
    for(let j=0;j<4;j++){
      const pw=W/4,x=j*pw,{p,heading}=state(j,round,t,a,b)
      const frame:Frame={time:i/10,player:[...cfg.room.spawn],heading:0,outcome:'active',robots:[{id:'R1',position:p,heading}]}
      panes[j].view.render(frame,'omniscient',opts)
      g.drawImage(panes[j].canvas,x+5,8,pw-10,438)
      g.fillStyle='rgba(255,255,255,.86)';g.fillRect(x+222,18,162,31)
      g.fillStyle=text;g.font='600 15px sans-serif';g.textAlign='right';g.fillText(`DYNAMIC ROUND ${round+1}`,x+376,39);g.textAlign='left'
      caption(g,x,pw,names[j])
    }
    return out.toDataURL('image/png').split(',')[1]
  }
  return {count,paint,canvas:out}
}
