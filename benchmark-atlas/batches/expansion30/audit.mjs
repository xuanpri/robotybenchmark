// Additional cross-checks on the archived data; no reconstruction of pixel evidence.
import {readFileSync,writeFileSync} from 'node:fs'
import assert from 'node:assert/strict'
import {createHash} from 'node:crypto'
import {replay,session} from './runner.js'
const root=new URL('./',import.meta.url),catalog=JSON.parse(readFileSync(new URL('design.json',root)))
const read=(dir,name)=>JSON.parse(readFileSync(new URL(name,dir)))
assert.equal(catalog.length,30);assert.equal(new Set(catalog.map(r=>r['设计 ID'])).size,30)
for(const r of catalog){
 const id=r['设计 ID'],dir=new URL('evidence/'+id+'/',root),report=read(dir,'branches.json'),c=read(dir,'certificate.json'),film=read(dir,'trajectory.json')
 assert.equal(c.branchesSHA256,createHash('sha256').update(readFileSync(new URL('branches.json',dir))).digest('hex'))
 const failures=[]
 for(const seed of c.pair){if(c.history[seed].changed<16)failures.push({test:'member temporal history below 16 pixels',example:{seed,pixels:c.history[seed].changed}})}
 if(c.pair.every(n=>c.history[n].history.join('/')===c.history[c.pair[0]].history.join('/')))failures.push({test:'identical early histories',example:c.pair})
 // Preserve both members' observed public terminal receipts as well as running prefixes.
 const maps=c.pair.map(n=>new Map(report.worlds[n].nodes.map(v=>[JSON.stringify(v.path),v])))
 const publicDivergences=[]
 for(const [key,a] of maps[0]){const b=maps[1].get(key);if(b&&a.outcome!==b.outcome)publicDivergences.push({path:a.path,outcomes:[a.outcome,b.outcome]})}
 for(const f of failures)if(!c.failures.some(x=>x.test===f.test))c.failures.push(f)
 if(c.failures.length)c.status='FAILED'
 c.publicDivergencesAfterCommitment=publicDivergences
 assert(publicDivergences.every(v=>v.path.some(a=>!['observe','walk','wait'].includes(a))))
 for(const w of report.worlds){
  const e=session(id,w.seed);assert.equal(e.step('act').accepted,false);assert.equal(e.state().t,0)
  assert.equal(w.oracle.outcome,'success');assert.equal(replay(id,w.seed,w.oracle.plan).state().outcome,'success')
  assert(w.nodes.some(v=>v.outcome==='timeout'));assert(w.wins.some(p=>JSON.stringify(p)===JSON.stringify(w.oracle.plan)))
 }
 assert.equal(film.outcome,'success');assert.equal(film.commands.at(-1).after.outcome,'success')
 const md5=readFileSync(new URL('video.framemd5',dir),'utf8').split('\n').filter(l=>l.startsWith('0,')).length
 assert.equal(md5,4*film.commands.at(-1).after.t+1)
 if(id==='10-L2')for(const w of report.worlds)for(const plan of w.wins){const e=replay(id,w.seed,plan);assert.deepEqual(e.state().sent,[0,1]);assert(plan.some(a=>a.startsWith('store'))&&plan.includes('release'))}
 if(id==='17-L2')for(const w of report.worlds)for(const plan of w.wins){assert(plan.some(a=>a.startsWith('cargo')));assert(plan.some(a=>a.startsWith('route')))}
 if(id==='30-L2')for(const w of report.worlds)for(const plan of w.wins){assert.equal(plan.filter(a=>a==='unload').length,2);assert.equal(new Set(replay(id,w.seed,plan).state().picked).size,2)}
 if(id==='46-L1')assert(report.allFixed.length>0)
 writeFileSync(new URL('certificate.json',dir),JSON.stringify(c))
 console.log(id,c.status,'8 oracle replays, tree, video and public receipt checks OK')
}
