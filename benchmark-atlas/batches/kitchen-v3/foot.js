import {oracle} from './kernel'
import {kitchen} from './scene'
export function check(level){const s=kitchen(level),rows=[],bad=[]
 try{for(let seed=0;seed<8;seed++){const e=oracle(level,seed)
 for(let n=0;n<=4*e.clock();n++){const f=e.sample(n/4);s.sync(f);const gaps=s.wheelContact(f);const row={seed,t:n/4,gaps};rows.push(row);if(gaps.some(v=>v===null||v>.055))bad.push(row)}}}
 finally{s.dispose()}return {rows,bad}}
