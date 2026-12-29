import fs from 'node:fs'
process.env.CHART='1'
const {code}=await import('../../phaseE3/e4b/culled.mjs')
const oven=fs.readFileSync('phaseE3/e4b/oven.mjs','utf8').match(/replace\('p\?1.17[^,]+,'([^']+)'\)/)[1]
// Skip the diagnostic extra mask renders. Check both actual inputs against the published hashes.
const js=code.replace('p ? 1.17 - 1.28 * u : 0.65 + 1.28 * u',oven)
 .replace(/const seen = m.cue.map\(\(arr\) => \{[\s\S]*?measure: event.measure \}\);/, 'if(state2!==JSON.stringify(pose2()))throw Error("pose drift");rows.push({id:w.id,g:w.g,i:w.index,j,png,full});')
if(!js.includes(oven)||js.includes('measure: event.measure'))throw Error('unexpected bundle')
fs.writeFileSync(new URL('./scene.js',import.meta.url),js)
