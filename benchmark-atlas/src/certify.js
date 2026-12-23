import {gateLab,gpu} from './gate-camera'
import {patrolLab} from './patrol-camera'
export function lab(){
 const renderer=gpu(960,540),scenes=new Map(),cache=new Map()
 async function capture(lab,mode,key){
  const id=JSON.stringify([mode,key])
  if(!cache.has(id)){
    lab.draw(mode)
    const bytes=await (await new Promise(r=>renderer.domElement.toBlob(r))).arrayBuffer()
    cache.set(id,Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256',bytes)),v=>v.toString(16).padStart(2,'0')).join(''))
  }
  return cache.get(id)
 }
 return async function check({template,pairId,split,members,mirror,cutoff}){
  const sceneKey=template+(mirror?'W':'E')
  if(!scenes.has(sceneKey))scenes.set(sceneKey,template==='gate'?gateLab(renderer):patrolLab(renderer,mirror))
  const lab=scenes.get(sceneKey),gate=template==='gate',reasons=new Set(),frames=[],hist=[[],[]],hiddenStates=[new Set(),new Set()],signalHashes=new Map()
  const clear=probes=>probes.every(p=>p.inside&&!p.block),blocked=probes=>probes.every(p=>p.block)
  const geo=gate?lab.diagnostics():null
  if(geo&&(!clear(geo.clear)||!clear(geo.full)||!blocked(geo.blocked)))reasons.add('GATE_PROBE_FAILURE')
  for(let i=0;i<members[0].length;i++){
    const pair=[]
    for(let j=0;j<2;j++){
      const s=members[j][i],key=gate?[sceneKey,s.ratio,s.opaque,s.progress]:[sceneKey,s.state.player,s.state.robot.pos,s.state.robot.heading]
      if(gate)lab.set(s.ratio,s.opaque,s.progress)
      else lab.set(s.state)
      const hidden=gate?s.opaque:s.state.player[0]!==1,signal=JSON.stringify(gate?s.ratio:[s.state.robot.pos,s.state.robot.heading])
      if(s.tick>=cutoff&&!hidden)reasons.add('REOBSERVATION_SHORTCUT')
      const limited=await capture(lab,'limited',key),full=await capture(lab,'full',key)
      if(hidden){
        // Compare to a fixed counterfactual even if both pair members happen to agree.
        if(gate)lab.set(0,s.opaque,s.progress)
        else lab.set({...s.state,robot:{pos:[5,1],heading:'N'}})
        const ref=gate?[sceneKey,0,s.opaque,s.progress]:[sceneKey,s.state.player,[5,1],'N']
        if(await capture(lab,'limited',ref)!==limited)reasons.add('PHYSICAL_PIXEL_LEAK')
        if(gate)lab.set(s.ratio,s.opaque,s.progress)
        else lab.set(s.state)
        hiddenStates[j].add(signal)
      }
      else hist[j].push(limited)
      if(!gate){
        const g=lab.diagnostics()
        if(!clear(g.full)||!(hidden?blocked(g.limited):clear(g.limited)))reasons.add('PATROL_SIGHTLINE_MISMATCH')
      }
      for(const [digest,signalValue] of [[full,signal],...(!hidden?[[limited,signal]]:[])]){
        if(signalHashes.has(digest)&&signalHashes.get(digest)!==signalValue)reasons.add('UNRESOLVED_VISIBLE_STATES')
        signalHashes.set(digest,signalValue)
      }
      pair.push({tick:s.tick,limited,full,hidden,signal})
    }
    if(pair[0].tick!==pair[1].tick||pair[0].hidden!==pair[1].hidden)reasons.add('SCHEDULE_MISMATCH')
    if(pair[0].hidden&&pair[0].limited!==pair[1].limited)reasons.add('HIDDEN_PIXELS_DIFFER')
    frames.push(pair)
  }
  if(JSON.stringify(hist[0])===JSON.stringify(hist[1]))reasons.add('NO_HISTORICAL_DIFFERENCE')
  if(hiddenStates.some(s=>s.size<2))reasons.add('NO_HIDDEN_EVOLUTION')
  if(!frames.some(p=>p[0].hidden&&p[0].full!==p[1].full))reasons.add('NO_FULL_CONTROL')
  return {pairId,template,split,status:reasons.size?'HEADLESS_VALIDATED':'VISUAL_VALIDATED',reasons:[...reasons],geo,frames}
 }
}
