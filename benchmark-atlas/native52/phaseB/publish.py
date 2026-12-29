from audit import HERE,read,csv,json,labels,hard
def table(k):return list(csv.DictReader(open(HERE/(k+'.csv'),encoding='utf-8-sig')))
data=[table('scenes'),table('trials'),read(HERE/'details.json'),labels,sorted(hard)]
assert len(data[0])==52 and len(data[1])==len(data[2])==1872
page="""<!doctype html><html lang=zh><meta charset=utf-8><title>Full · 阶段 B 复核</title>
<style>body{font:16px/1.6 system-ui;margin:0;background:#f5f2ea;color:#153d3b}header{background:#123735;color:white;padding:16px 4vw}main{margin:18px 4vw}a{color:inherit}select,button{font:inherit;padding:6px;border:1px solid #9baea7;border-radius:5px;background:white;color:inherit;max-width:100%}button{cursor:pointer}nav{display:flex;gap:8px;flex-wrap:wrap;position:sticky;top:0;background:#f5f2ea;padding:10px 0}figure{margin:0}img{display:block;width:100%}section{display:grid;grid-template-columns:repeat(auto-fit,minmax(min(100%,480px),1fr));gap:15px}details,p{background:white;padding:10px 15px;border-radius:6px}pre{white-space:pre-wrap;overflow-wrap:anywhere}.red{color:#a53914}h2{margin:4px 0}</style>
<header><h2>阶段 B　物理、身份与运动连续性</h2>Full v2.5　52 场 · 1,872 题 · 9,360 帧　｜　<a href="scenes.csv">场地表</a>　<a href="trials.csv">逐题表</a>　<a href="报告.md">方法与边界</a></header>
<main><nav><select id="filter"><option>全部</option><option>确认问题</option><option>需复看</option><option>未检出</option></select><select id="scene"></select><select id="trial"></select><button id="prev">上一题</button><button id="next">下一题</button></nav><div id="view"></div></main>
<script>const [S,T,D,L,H]=DATA,el=id=>document.getElementById(id),scene=el('scene'),trial=el('trial'),filter=el('filter')
function scenes(){let ids=new Set(T.filter(t=>filter.value=='全部'||t.status==filter.value).map(t=>t.id.slice(0,2)))
scene.replaceChildren(...S.filter(s=>ids.has(s.scene)).map(s=>new Option(s.scene+' '+s.name+' · '+s.status,s.scene)));if(!scene.length){trial.replaceChildren();el('view').textContent='该分类没有题目';return}
if([...scene.options].some(x=>x.value===location.hash.slice(1)))scene.value=location.hash.slice(1)
trials()}
function trials(){trial.replaceChildren(...T.filter(t=>t.id.startsWith(scene.value+'-')&&(filter.value=='全部'||t.status==filter.value)).map(t=>new Option(t.id+' '+t.status,t.id)));show()}
function show(){const id=trial.value,s=S.find(r=>r.scene===scene.value),d=D[id],t=T.find(r=>r.id===id)
el('view').innerHTML='<h2>'+s.scene+' '+s.name+'　'+t.status+'</h2>本场确认 '+s.fail+'　需复看 '+s.review+'　未检出 '+s.clear+'　<a href="raw/'+s.scene+'.json.gz">三维记录</a><p>'+d.prompt+'</p>'+
Object.entries(d.flags).map(([k,v])=>'<details><summary class="'+(H.includes(k)?'red':'')+'">'+(H.includes(k)?'确认 · ':'复看 · ')+L[k]+'　'+v.length+' 条</summary><pre>'+v.map(a=>a[0]+' s　'+JSON.stringify(a[1])).join('\\n')+'</pre></details>').join('')+
'<p>开局各槽像素中心 '+JSON.stringify(d.centres)+'。原场景 4 Hz 补查命中机身的原生秒数 '+s.core_times+'，轮底预警 '+s.wheel_times+'。补查沿用原场景时钟，单独记录。未检出仅指已检查项目。</p><section>'+d.images.map((p,i)=>'<figure><figcaption>'+[0,1,2,3,5][i]+' 秒 · Full</figcaption><a target="_blank" href="../'+p+'"><img src="../'+p+'"></a></figure>').join('')+'</section>'}
filter.onchange=scenes;scene.onchange=trials;trial.onchange=show;for(const [id,k] of [['prev',-1],['next',1]])el(id).onclick=()=>{if(!trial.length)return;trial.selectedIndex=(trial.selectedIndex+k+trial.length)%trial.length;show()};scenes()</script></html>"""
(HERE/'review.html').write_text(page.replace('DATA',json.dumps(data,ensure_ascii=False).replace('</','<\\/')))
