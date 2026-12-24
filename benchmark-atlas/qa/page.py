from pathlib import Path
import json
p=Path(__file__).resolve().parent
src=(p.parent/'collection/app.bundle').read_text()
src=src[:src.index('  function button(name, fn)',src.index('  function load(it, seed, manual)'))]+'''
let lastQA
return (id,seed,path,t)=>{
const k=JSON.stringify([id,seed,path])
if(lastQA!==k){run?.dispose();item=inventory_default.find(x=>x.id===id);run=load(item,seed,!!path);if(path)for(const a of path)run.step(a);lastQA=k}
const pair=run.draw(Math.min(run.end(),t))
if(pair){copy('full',pair[0]);copy('limited',pair[1])}
return run.end()
}
})();'''
r=json.loads((p/'results.json').read_text())
(p/'验收报告.html').write_text('''<!doctype html><meta charset=utf-8><title>Atlas · 104 关自动复核</title>
<style>body{background:#f6f4ed;color:#153a39;font:16px/1.6 system-ui;margin:2% auto;width:94%;max-width:1380px}section{display:flex;gap:1%;background:#123332;color:ivory;padding:1%}div{width:49.5%}canvas,textarea{display:block;width:100%}button,select{font:inherit;border:1px solid #aec1bb;padding:6px;background:white;color:inherit;border-radius:6px}button{cursor:pointer}input{width:60%}pre{white-space:pre-wrap}small{color:#885125}</style>
<h2>ATLAS　/　52 个场地 · 104 关　 A–C 初筛</h2>
<p>832 / 832 Oracle 成功　·　104 / 104 暂停通过　·　所有关卡的初始观察均低于建议线。标记供复查，未做配对认证。</p>
<select id="filter"></select> <select id="sel"></select> <button id="next">下一关</button> <select id="path"></select>
<p id="desc"></p><section><div>FULL 全景<canvas id="full" width="512" height="320"></canvas></div><div>LIMITED 第一人称<canvas id="limited" width="512" height="320"></canvas></div></section>
<button id="play">播放 / 暂停</button> <input id="bar" type="range" step=".25" min="0" value="0"><b id="tick"></b>
<p id="warn"></p><small>时间轴按 4 Hz 回放。插帧仅供复核。指标与下方证据均对应种子 0 或全开发集，切换回放不重算。</small>
<textarea id="note" placeholder="本关批注，自动本地保存"></textarea><button id="out">导出批注</button>
<details><summary>检查数据和原始记录</summary><p id="links"></p><pre id="info"></pre></details><script>'''+src.replace('</script','<\\/script')+'''
const rows='''+json.dumps(r['data'],ensure_ascii=False,separators=(',',':')).replace('</','<\\/')+'''
const el=x=>document.getElementById(x), labels={short:'观察偏短',fixed:'共用成功序列',early:'可见时可行动并成功',pair:'首秒区分度不足',single:'首秒可查表',reference:'参照待明确',jump:'边界跳变',motion:'速度或触距',contact:'接地或近障',readability:'目标可读性',dynamic:'首秒变化偏弱',style:'风格偏差',terminal:'终态疑点',drift:'与旧测量差异'}
let d,loop
const pick=el('sel'),filterBy=el('filter'),track=el('path'),slider=el('bar'),notes=JSON.parse(localStorage.atlasQA||'{}')
filterBy.add(new Option('全部关卡',''))
for(let [k,v] of Object.entries(labels))filterBy.add(new Option(v+' · '+rows.filter(x=>x.flags.includes(k)).length,k))
function draw(){slider.max=Atlas(d.id,+track.value%8,d.paths[+track.value-7]?.path||null,+slider.value);el('tick').textContent=slider.value+' / '+slider.max+' s'}
function reset(){clearInterval(loop);loop=null;slider.value=0;draw()}
function change(){d=rows.find(x=>x.id===pick.value);track.length=0;for(let i=0;i<8;i++)track.add(new Option('Oracle · '+i,i))
d.paths.slice(1).forEach((p,i)=>track.add(new Option(p.status+' · 0',8*(i+1))))
el('desc').textContent=[d.spec.objective,d.spec.cue,d.spec.hidden].join('　/　')
el('warn').textContent='初筛　'+d.flags.map(x=>labels[x]||x).join(' · ')+'　｜　可见时刻 '+d.seen.join('、')+' 秒　｜　Full 最小组 '+d.minGroup+' px'
el('note').value=notes[d.id]||'';el('info').textContent=JSON.stringify(d,null,2);el('links').innerHTML=['worlds','motion','raw'].map(k=>'<a href="'+k+'/'+d.id+'.json">'+k+'</a>').join('　');reset()}
function list(){pick.length=0;for(const x of rows)if(!filterBy.value||x.flags.includes(filterBy.value))pick.add(new Option(x.id+' '+x.spec.title,x.id));if(pick.length)change()}
filterBy.onchange=list;pick.onchange=change;track.onchange=reset;slider.oninput=draw
el('next').onclick=()=>{pick.selectedIndex=(pick.selectedIndex+1)%pick.length;change()}
el('play').onclick=()=>{if(loop){clearInterval(loop);loop=null;return}if(+slider.value>=+slider.max)slider.value=0;loop=setInterval(()=>{slider.stepUp();draw();if(+slider.value>=+slider.max){clearInterval(loop);loop=null}},250)}
el('note').oninput=e=>{notes[d.id]=e.target.value;localStorage.atlasQA=JSON.stringify(notes)}
el('out').onclick=()=>{let a=document.createElement('a');a.href=URL.createObjectURL(new Blob([JSON.stringify(notes,null,2)]));a.download='atlas-qa-notes.json';a.click()}
list()</script>'''.replace('d.paths[+track.value-7]?.path||null','(+track.value>=8?d.paths[+track.value/8].path:null)'))
