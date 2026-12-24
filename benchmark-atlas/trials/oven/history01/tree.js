import {episode} from './episode'
export function enumerate(level){
 const worlds=[]
 for(let seed=0;seed<8;seed++){
  const fresh=()=>episode('oven',level,seed)
  const play=path=>{const e=fresh();for(const a of path)if(!e.step(a).accepted)throw Error(a);return e}
  const nodes=[],wins=[]
  function visit(path){
   const e=play(path),status=e.outcome(),t=e.clock(),legal=status==='running'?e.legal():[]
   nodes.push({path,t,status,legal})
   if(status==='success')wins.push(path.at(-1).at(-1)+'@'+e.segments.at(-1).start)
   for(const a of legal)visit([...path,a])
  }
  visit([])
  const oracle=nodes.find(n=>n.status==='success')
  if(!oracle||play(oracle.path).outcome()!=='success'||fresh().step('execute0').accepted)throw Error('runner')
  worlds.push({seed,level,nodes,wins,oracle})
 }
 const pairs=[]
 for(const a of worlds)for(const b of worlds)if(a.seed<b.seed)pairs.push({members:[a.seed,b.seed],shared:a.wins.filter(x=>b.wins.includes(x))})
 return {level,worlds,pairs,blindCandidate:pairs.find(p=>!p.shared.length)}
}
