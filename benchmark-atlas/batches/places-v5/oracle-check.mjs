import assert from 'node:assert/strict'
import {writeFileSync} from 'node:fs'
import {oracle,replay} from '../sets-v4/runner.js'
import {sites} from '../sets-v4/rules.js'
const runs=[]
for(const task of Object.keys(sites)){
  for(const level of ['L1','L2']){
    for(let seed=0;seed<8;seed++){
      const id=task+'-'+level,{plan}=oracle(id,seed)
      const result=replay(id,seed,plan).state().outcome
      runs.push({id,seed,plan,result})
      assert.equal(result,'success',id+' seed '+seed)
    }
  }
}
writeFileSync(new URL('./oracle-runs.json',import.meta.url),JSON.stringify(runs,null,2))
console.log(runs.length+' individual Oracle runs reached success')
