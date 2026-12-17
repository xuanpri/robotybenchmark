import assert from 'node:assert/strict'
import {build} from 'vite'
const bundle=await build({logLevel:'error',build:{write:false,lib:{entry:'src/layout.ts',formats:['es']}}})
const {variants,makeRun,longPeriod,exitFor,longCalibration}=await import(
  'data:text/javascript;base64,'+Buffer.from(bundle[0].output[0].code).toString('base64'))
const prefixes=new Map(), routes=new Map(), lengths=[], times=[]
for(let n=20;n<=80;n++){
  const speed=n/10
  const original=makeRun(speed), run=makeRun(speed,true)
  assert.deepEqual(original.choices,run.choices.slice(0,2))
  assert.equal(original.slot,2*Number(original.choices[1])+Number(original.choices[0]))
  assert.equal(run.splits.length,6)
  assert.ok(run.length>original.length*1.6 && run.arrival<longPeriod-.9)
  const prefix=run.choices.slice(0,2).join()
  if(!prefixes.has(prefix)) prefixes.set(prefix,new Set())
  prefixes.get(prefix).add(run.slot)
  const key=run.choices.map(Number).join('')
  if(routes.has(key)) assert.equal(routes.get(key),run.slot)
  routes.set(key,run.slot)
  lengths.push(run.length)
  times.push(run.arrival)
  for(let i=0;i<6;i++){
    assert.notEqual(exitFor(run.choices.map((v,j)=>i===j?!v:v)),run.slot)
  }
  for(let t=0;t<=run.arrival;t+=1/120){
    assert.ok(run.at(t).distanceTo(run.at(t+1/120))<.11)
  }
}
assert.equal(prefixes.size,4)
for(const exits of prefixes.values()) assert.equal(exits.size,4)
assert.equal(new Set(longCalibration.map(v=>makeRun(v,true).slot)).size,4)
for(const v of [false,true]){
  const run=makeRun(4.4,v)
  console.log(v?'V2':'V1',run.length,run.arrival,run.slot)
}
console.log('V2 routes',routes.size,'length',Math.min(...lengths),Math.max(...lengths),'time',Math.min(...times),Math.max(...times))
for(const variant of variants){
  const arrivals=[]
  for(let n=20;n<=80;n++){
    const run=makeRun(n/10,true,variant)
    assert.deepEqual(run.choices,makeRun(n/10,true).choices)
    assert.ok(run.arrival<18)
    arrivals.push(run.arrival)
    for(let t=0;t<=run.arrival;t+=1/120){
      assert.ok(run.at(t).distanceTo(run.at(t+1/120))<.11)
    }
  }
  console.log(variant.name,makeRun(4.4,true,variant).length,Math.min(...arrivals),Math.max(...arrivals))
}
