import {episode} from '../embodied-v2/episode'
export function solve(seed){
 const valid=[]
 for(let t=5;t<=29;t++)for(let k=0;k<2;k++){
 const e=episode('oven',2,seed)
 for(const a of ['wait','prepare','route'+k,...Array(t-4).fill('wait'),'execute'+k])if(!e.step(a).accepted)throw Error(a)
 if(e.outcome()==='success')valid.push([t,k+1])
 }
 return valid
}
