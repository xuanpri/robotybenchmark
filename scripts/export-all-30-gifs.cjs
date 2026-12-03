// Offline, resumable export of the 30 formal Scene 1/2 runs.
const fs=require('node:fs'),path=require('node:path'),{spawnSync}=require('node:child_process')
const root='results/scene-variants/all-30-gifs',temp=path.join(root,'.mp4-cache')
fs.mkdirSync(temp,{recursive:true})
const node=process.execPath,python=process.env.VIDEO_PYTHON||'/home/jiaxuanren/miniconda3/envs/opsd/bin/python'
const conditions=[
  ['text-overhead','hybrid-A-N1-known-run-',false],
  ['text-first-person','hybrid-A-N1-first-person-known-run-',true],
  ['text-only','hybrid-A-N1-text-known-run-',false],
  ['image-overhead','hybrid-A-N1-image-only-run-',false],
  ['image-first-person','hybrid-A-N1-first-person-only-run-',true],
]
const rows=[]
function run(command,args,extra={}){
  const result=spawnSync(command,args,{stdio:'inherit',env:{...process.env,...extra}})
  if(result.status!==0)throw Error(`${path.basename(command)} failed (${result.status}): ${args.join(' ')}`)
}
function render(replay,output,layout){
  if(fs.existsSync(output))return
  run(node,['scripts/video.cjs',replay,output,layout,'simulation'])
}
for(const scene of [1,2])for(const [condition,scene1Prefix,dual] of conditions)for(let runIndex=1;runIndex<=3;runIndex++){
  const n=String(runIndex).padStart(3,'0')
  const source=scene===1?path.join('results',scene1Prefix+n):path.join('results/scene-variants',`scene-2-${condition}-run-${n}`)
  const replay=path.join(source,'replay.json'),stem=`scene-${scene}-${condition}-run-${n}`,gif=path.join(root,stem+'.gif')
  if(!fs.existsSync(replay))throw Error('Missing formal replay: '+replay)
  if(!fs.existsSync(gif)){
    const overhead=path.join(temp,stem+'-omniscient.mp4')
    render(replay,overhead,'omniscient')
    if(dual){
      const first=path.join(temp,stem+'-first-person.mp4')
      render(replay,first,'first-person')
      run(python,['scripts/encode-dual-view-gif.py',first,overhead,gif,'10','640'])
    }else run(python,['scripts/encode-replay-gif.py',overhead,gif,'10','960'])
  }
  const stat=fs.statSync(gif)
  rows.push({scene,condition,run:runIndex,view:dual?'first-person + omniscient':'omniscient',source,gif:path.basename(gif),bytes:stat.size})
  fs.writeFileSync(path.join(root,'manifest.json'),JSON.stringify({count:rows.length,target:30,rows},null,2)+'\n')
  console.log(`[${rows.length}/30] ${gif}`)
}
fs.writeFileSync(path.join(root,'README.md'),`# Scene 1/2 formal replay GIFs\n\nAll files are offline renders of formal experiment replays. First-person conditions use synchronized dual views: first-person on the left and omniscient overhead on the right. Other conditions use the omniscient overhead view.\n\nTotal: ${rows.length} GIFs. See \`manifest.json\` for source mapping.\n`)
