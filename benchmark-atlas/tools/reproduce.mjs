import {mkdtempSync,readFileSync,writeFileSync,readdirSync} from 'node:fs'
import {tmpdir} from 'node:os'
import {join} from 'node:path'
import {spawnSync} from 'node:child_process'
import {createHash} from 'node:crypto'
import assert from 'node:assert/strict'
import {root} from './browser.mjs'
const temp=mkdtempSync(join(tmpdir(),'out-of-view-atlas-'))
const run=spawnSync(process.execPath,['--import','../MultiRobotStealthArena/node_modules/tsx/dist/loader.mjs','tools/validate.mjs',temp],{cwd:root,encoding:'utf8'})
if(run.status!==0)throw Error(run.stderr||run.error?.message)
const files=['levels.json',...readdirSync(temp+'/levels').sort().flatMap(dir=>['validation.json','oracle.json'].map(f=>'levels/'+dir+'/'+f))]
const hashes={}
for(const file of files){
 const bytes=readFileSync(join(temp,file))
 assert.deepEqual(bytes,readFileSync(root+'evidence/'+file),file)
 hashes[file]=createHash('sha256').update(bytes).digest('hex')
}
writeFileSync(root+'evidence/reproduction.json',JSON.stringify({status:'passed',files:files.length,hashes},null,2)+'\n')
console.log(files.length+' regenerated headless manifests, level index and replay files matched byte for byte.')
