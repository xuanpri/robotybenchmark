from pathlib import Path
import json,csv,os
os.chdir(Path(__file__).resolve().parent)
def table(x):return list(csv.DictReader(open(x+'.csv',encoding='utf-8-sig')))
def read(p):return json.loads(Path(p).read_text())
scenes=table('scenes');trials=table('trials');total=table('summary')[0]
jobs={r['id']:r for r in read('../jobs.json')['jobs']}
for s in scenes:
    result=read('predictions/'+s['scene']+'.json')['results']
    s['items']=[r for r in trials if r['id'] in result]
    for r in s['items']:
        j=jobs[r['id']]
        r.update(prompt=j['prompt'][0],images=j['images'],valid=j['valid'],measure=result[r['id']]['observed'])
pairs=read('verified.json')
pairs.update(read('../revision25/new.json'))
pairs['49']['test']=read('../revision25/regression.json')['49']
methods=read('../revision25/methods.json')
for site in scenes:site['change']=methods.get(site['scene'],'')
for sid,v in read('regression.json').items():pairs[sid]['test']=v
html="""<!doctype html><html lang=zh><meta charset=utf-8><meta name=viewport content="width=device-width,initial-scale=1"><title>阶段 C · Full 视觉求解</title>
<style>body{margin:0;background:#f6f3eb;color:#193f40;font:16px/1.6 system-ui}header{background:#153d3f;color:#fff;padding:18px 4vw}a{color:inherit}main{margin:1em 4vw}nav{display:flex;flex-wrap:wrap;gap:7px;position:sticky;top:0;background:#f6f3eb;padding:8px 0}select,button{background:white;color:inherit;font:inherit;border:1px solid #8baca9;padding:6px;max-width:100%;border-radius:6px}h2{margin:0}article,details{padding:12px 16px;margin:.6em 0;background:white;border-radius:7px}.warn{border-left:5px solid #d4893a}.pics{display:grid;grid-template-columns:repeat(auto-fit,minmax(min(100%,455px),1fr));gap:13px}img{display:block;width:100%;border-radius:5px}pre{white-space:pre-wrap;overflow-wrap:anywhere}b{color:#a54923}figure{margin:0}summary,button{cursor:pointer}</style>
<header><h2>阶段 C　Full 视觉求解 · v2.5</h2>52 场 · 1,872 题　最早联合命中 EXACT　可行 SUCCESS　｜　<a href="scenes.csv">逐场表</a>　<a href="trials.csv">逐题表</a>　<a href="报告.md">方法和限制</a></header>
<main><nav><select id=scene></select><select id=scope><option>全部</option><option>非最早解</option><option>未成功</option></select><select id=trial></select><button id=next>下一题</button></nav><div id=content></div></main>
<script>const [S,P]=DATA,$=x=>document.getElementById(x),scene=$('scene'),scope=$('scope'),trial=$('trial'),times=[0,1,2,3,5]
scene.replaceChildren(...S.map(s=>new Option(s.scene+' '+s.name+'　'+s.exact+'/36'+(P[s.scene]?' · 反例复测':''),s.scene)))
function pics(paths){return '<div class="pics">'+paths.map((p,i)=>'<figure><figcaption>'+times[i]+' 秒</figcaption><a target="_blank" href="'+p+'"><img src="'+p+'"></a></figure>').join('')+'</div>'}
function choices(){let s=S[+scene.value-1],rows=s.items.filter(r=>scope.selectedIndex===0||(scope.selectedIndex===1?r.exact:r.success)==='0')
trial.replaceChildren(...rows.map(r=>new Option(r.id+' · '+r.reason,r.id)));show()}
const ans=v=>v.map(([t,k])=>k+' @ '+t+' 秒').join('、')
function show(){const s=S[+scene.value-1],r=s.items.find(i=>i.id===trial.value),p=P[s.scene]
let h='<h2>'+s.scene+' '+s.name+'</h2>最早方案 '+s.hit+'/36　最早秒数 '+s.time_hit+'/36　联合 '+s.exact+'/36　可行 '+s.success+'/36'
if(s.change)h+='<p>'+s.change+'</p>'
const root=s.scene==='49'?'../revision25/new/':'aliases/'
if(p)h+='<details class="warn"><summary>原同图反例复测 · 五帧均可区分</summary>不计入发布题。每帧变化超过 10 色阶的像素数为 '+p.test.delta.join('、')+'。下列方案按方案号 @ 启动秒数显示。'+['left','right'].map((k,j)=>'<h3>世界'+(j?'乙':'甲')+'</h3>预测 '+ans([p.test[k].predicted])+'　'+(p.test[k].exact?'命中最早解':'未命中最早解')+'<br>全部可行解 '+ans(p[k].valid)+pics(times.map((_,i)=>root+s.scene+'/'+k+i+'.png'))).join('')+'<a href="'+(s.scene==='49'?'../revision25/new.json':'verified.json')+'">参数与图像摘要</a>　<a href="'+(s.scene==='49'?'../revision25/regression.json':'regression.json')+'">读图预测</a></details>'
if(r){h+='<article>'+r.prompt+'</article><article><b>'+r.reason+'</b>　预测 '+(r.pick?r.pick+' @ '+r.start+' 秒':'未解出')+'　最早 '+r.targets+' @ '+r.earliest+' 秒<br>全部可行解　'+ans(r.valid)+'</article>'+pics(r.images.map(x=>'../'+x))+'<details><summary>视觉标定读数 · 按测量通道排列</summary><pre>'+r.measure.map(a=>a.map(x=>x.toFixed(4)).join('　')).join('\\n')+'</pre>仅为模板拟合值，部分共用同一运动通道。</details>'}else h+='<article>本场没有符合筛选条件的题。</article>'
$('content').innerHTML=h}
scene.onchange=scope.onchange=choices;trial.onchange=show;$('next').onclick=()=>{if(trial.length){trial.selectedIndex=(trial.selectedIndex+1)%trial.length;show()}}
if(+location.hash.slice(1)>0&&+location.hash.slice(1)<=52)scene.value=location.hash.slice(1).padStart(2,'0');choices()</script></html>"""
Path('review.html').write_text(html.replace('EXACT',total['exact']).replace('SUCCESS',total['success']).replace('DATA',json.dumps([scenes,pairs],ensure_ascii=False,separators=(',',':')).replace('</','<\\/')))
