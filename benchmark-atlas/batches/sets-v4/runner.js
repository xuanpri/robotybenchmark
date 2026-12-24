import {createEpisode} from '../../../benchmark-stage1/src/runner'
import {parameters,initial,legal,next,duration} from './rules'
const ids=['observe','walk','wait','unload','release','deliver','act',...['cargo','route','pick','send','store'].flatMap(k=>[k+'0',k+'1'])]
export function session(id,seed,approach=false){
 const p=parameters(id,seed),history=[]
 if(approach==='blade-approach')p.approach=true
 if(approach==='parallel-lanes')p.parallelLanes=true
 let state=initial()
 const episode=createEpisode({tickUs:1000000,deadlineTick:p.deadline,actions:ids.map(id=>({id,durationTicks:duration(p,state,id)})),open:()=>({
  read:()=>({observation:{},view:{}}),inspect:()=>state,readLegacyTrace:()=>[],accepts:a=>legal(p,state).includes(a),
  advance(a,n,end){const before=state;state=next(p,state,a);if(state.t!==end)throw Error('Clock divergence')
   history.push({a,before,after:state})
   return {tick:end,outcome:state.outcome,samples:[],events:state.outcome==='running'?[]:[{tick:end,kind:state.outcome==='failure'?'physical_failure':state.outcome,name:state.outcome}]}
  }
 })},'partial')
 return {p,history,state:()=>state,actions:()=>legal(p,state),step:a=>episode.agent.execute({id:a})}
}
export function replay(id,seed,plan,approach=false){const e=session(id,seed,approach);for(const a of plan)if(!e.step(a).accepted)throw Error('Rejected '+a);return e}
export function enumerate(id,seed){
 const nodes=[],wins=[]
 function visit(path){
  const e=replay(id,seed,path),state=e.state(),actions=e.actions()
  const entry={path,t:state.t,actions,outcome:state.outcome,first:path.find(a=>!['observe','walk','wait'].includes(a))??null,continuation:null}
  nodes.push(entry)
  if(state.outcome==='success'){wins.push(path);entry.continuation=[];return []}
  for(const a of actions){const suffix=visit([...path,a]);if(suffix&&entry.continuation===null)entry.continuation=[a,...suffix]}
  return entry.continuation
 }
 visit([]);return {seed,nodes,wins}
}
// A truth-state planner uses dynamic programming over future transitions, independent of the runner enumeration.
export function oracle(id,seed,approach=false){
 const e=session(id,seed,approach),memo=new Map()
 function solve(s){
  if(s.outcome!=='running')return s.outcome==='success'?[]:null
  const key=JSON.stringify(s);if(memo.has(key))return memo.get(key)
  let best=null
  for(const a of legal(e.p,s)){const tail=solve(next(e.p,s,a));if(tail&&(!best||tail.length+1<best.length))best=[a,...tail]}
  memo.set(key,best);return best
 }
 const plan=solve(e.state());if(plan)for(const a of plan)e.step(a);return {plan,outcome:e.state().outcome}
}
