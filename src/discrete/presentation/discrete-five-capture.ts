import {setup as replaySetup} from '../dynamics/capture'
import {instance,type Robot} from '../dynamics/world'
import {initial as symmetricInitial,advance as symmetricAdvance} from '../blind/environment'

const W=2000,H=330,roundTicks=16,rounds=3
const names=['symmetric_loop','identical_loop','parametric_shift','pattern_shift','pure_random'] as const

function symmetric(round:number):Robot[]{
  let r=symmetricInitial(0).robot
  const out:Robot[]=[]
  for(let t=0;t<roundTicks;t++){
    out.push({...r,pos:[...r.pos],cooldown:0,stutterRemaining:0,altNext:0})
    r=symmetricAdvance(r)
  }
  return out
}
function robots(name:typeof names[number],round:number):Robot[]{
  if(name==='symmetric_loop')return symmetric(round)
  const mode=name==='identical_loop'?'identical_loop':name
  const seed=name==='parametric_shift'?102:name==='pattern_shift'?101:104
  return instance(mode,seed,round+1).robots.slice(0,roundTicks)
}
function synthetic(name:typeof names[number]){
  const sequence=Array.from({length:rounds},(_,round)=>robots(name,round)).flat()
  const states=sequence.map((robot,t)=>({tick:t,player:[1,3] as [number,number],robot,outcome:'running' as const}))
  return {id:'presentation-'+name,mode:name,seed:101,phase:0,condition:'Omniscient',attempt:1,instance:{},states,steps:[],outcome:'running',
    public:{attempt:1,observations:states.map(s=>({tick:s.tick,player:s.player,outcome:s.outcome,robot:{pos:s.robot.pos,heading:s.robot.heading},source:'global'})),decisions:[],failureReason:null}}
}

export function setup(){
  const films=names.map(name=>{
    const before=new Set(document.querySelectorAll('canvas')),film=replaySetup(synthetic(name) as any)
    const canvas=[...document.querySelectorAll('canvas')].find(c=>!before.has(c))!
    canvas.style.cssText='position:fixed;left:-3000px;top:0;width:1920px;height:1080px'
    return {film,canvas}
  })
  const output=document.createElement('canvas');output.width=W;output.height=H;document.body.append(output)
  const g=output.getContext('2d')!,pw=W/names.length
  function paint(i:number){
    g.fillStyle='#eef2f5';g.fillRect(0,0,W,H)
    const round=Math.floor(i/roundTicks)
    for(let j=0;j<films.length;j++){
      films[j].film.paint(i);const x=j*pw
      g.drawImage(films[j].canvas,0,90,1920,900,x+4,48,pw-8,186)
      g.fillStyle='rgba(255,255,255,.88)';g.fillRect(x+268,14,118,29)
      g.fillStyle='#202630';g.font='600 15px sans-serif';g.textAlign='right';g.fillText(`ROUND ${round+1}`,x+377,34)
      g.font='600 20px monospace';g.textAlign='center';g.fillText(names[j],x+pw/2,292)
    }
    g.textAlign='left';return output.toDataURL('image/png').split(',')[1]
  }
  return {count:roundTicks*rounds,paint,canvas:output}
}
