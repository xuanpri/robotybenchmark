import {laboratory,bundle} from '../../../tools/browser.mjs'
import {writeFileSync,mkdirSync} from 'node:fs'
const js=await bundle('../trials/oven/history01/scan.js','S')
mkdirSync('audit',{recursive:true})
await Promise.all([[1,0],[2,0],[2,1]].map(([l,k])=>laboratory(async p=>{
 await p.addScriptTag({content:js})
 const tree=await p.evaluate(l=>S.enumerate(l),l)
 if(!k)writeFileSync('audit/tree'+l+'.json',JSON.stringify(tree))
 const pair=tree.blindCandidate.members
 for(const seed of [...pair,...tree.worlds.map(w=>w.seed).filter(x=>!pair.includes(x))]){
  const rows=await p.evaluate(a=>S.scan(...a),[l,seed,k,pair])
  writeFileSync('audit/'+[l,seed,k].join('-')+'.json',JSON.stringify(rows))
  console.log(l,seed,k,rows.length,rows.slice(0,4).map(r=>r.difference))
 }
})))
