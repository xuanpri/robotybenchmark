import {readFileSync,mkdirSync,writeFileSync} from 'node:fs'
import {oracle,enumerate} from './runner.js'
const rows=JSON.parse(readFileSync(new URL('design.json',import.meta.url)))
for(const row of rows){
 const id=row['设计 ID'],worlds=Array.from({length:8},(_,s)=>({...enumerate(id,s),oracle:oracle(id,s)}))
 const plans=worlds.map(w=>new Set(w.wins.map(JSON.stringify)))
 const intersect=(a,b)=>[...a].filter(v=>b.has(v))
 let pair=null
 for(let i=0;i<8&&!pair;i++)for(let j=i+1;j<8;j++)if(plans[i].size&&plans[j].size&&!intersect(plans[i],plans[j]).length){pair=[i,j];break}
 const dir=new URL('evidence/'+id+'/',import.meta.url);mkdirSync(dir,{recursive:true})
 const allFixed=[...plans[0]].filter(v=>plans.every(s=>s.has(v)))
 writeFileSync(new URL('branches.json',dir),JSON.stringify({id,pair:pair??[0,1],eligible:!!pair,allFixed,worlds}))
 console.log(id,worlds.filter(w=>w.oracle.outcome==='success').length+'/8',pair,worlds.reduce((n,w)=>n+w.nodes.length,0))
}
