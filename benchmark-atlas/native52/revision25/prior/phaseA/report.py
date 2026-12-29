from pathlib import Path
import csv,json,os
os.chdir(Path(__file__).resolve().parent)
load=lambda p:json.loads(Path(p).read_bytes())
rows=list(csv.DictReader(open('scenes.csv',encoding='utf-8-sig')))
data=load('measurements.json')
for r in rows:
 d=data[r['scene']]
 def severity(w):
  return ('不足12' in w['marks'], '边界' in w['marks'], '遮挡' in w['marks'],len(w['marks']),-min(min(v['ratio']) for v in w['objects']),-min(min(v['area']) for v in w['objects']))
 r['items']=[]
 for a,b in sorted(zip(d['before'],d['after']),key=lambda x:(severity(x[1])[:4],severity(x[0]),severity(x[1])),reverse=True):
  def compact(x):return dict(m=x['marks'],o=[{k:v[k] for k in ('area','ratio','box','delta')} for v in x['objects']])
  r['items'].append(dict(key=b['id'],a=compact(a),b=compact(b)))
old=sum(int(r['before_clear']) for r in rows);new=sum(int(r['clear']) for r in rows)
page="""<!doctype html><html lang="zh"><meta charset=utf-8><meta name=viewport content="width=device-width,initial-scale=1">
<title>Atlas · 阶段 A 视觉检查</title>
<style>*{box-sizing:border-box}body{margin:0;background:#f4f3ed;color:#183c3c;font:15px/1.55 system-ui}header{background:#133432;color:#fff;padding:20px 4vw}h1{font-size:23px;margin:0 0 5px}h2{font-size:21px;margin:0}main{margin:18px 3vw;display:grid;grid-template-columns:245px 1fr;gap:20px}aside{height:calc(100vh - 155px);overflow:auto}button,select,a{font:inherit;border:1px solid #acc3bf;border-radius:6px;padding:6px 9px;background:white;color:inherit;cursor:pointer}button.on{color:white;background:#12635c}aside button{width:100%;text-align:left;margin-bottom:5px}small{color:#a1491b;float:right}.on small{color:white}#pics{display:grid;grid-template-columns:1fr 1fr;gap:12px}figure{margin:0}img{width:100%;display:block}figcaption{padding:8px 0;font-weight:bold}.frame{position:relative}.rect{position:absolute;border:1px solid #ffcc06;box-shadow:0 0 0 1px #362d24}.rect span{position:absolute;bottom:100%;font-size:11px;background:#ffcc06;color:black;padding:0 2px}nav{display:flex;gap:6px;align-items:center;flex-wrap:wrap;margin:10px 0}details,article{background:white;padding:12px;border-radius:9px;margin-top:12px}table{width:100%;font-size:14px;text-align:left}td,th{border-bottom:1px solid #ddd;padding:5px}p{margin:7px 0}b{color:#a1491b}a{display:inline-block;text-decoration:none}section{min-width:0}@media(max-width:920px){main,#pics{grid-template-columns:1fr}aside{height:125px}}</style>
<header><h1>Atlas　/　阶段 A · v2.3 与 v2.4 对照</h1>52 场 × 36 题 × 5 帧　·　Full 512 × 320　·　无预警题数 OLD → NEW / 1,872　·　未调用模型</header>
<main><aside id=list></aside><section><h2 id=title></h2><p id=info></p><nav><select id=trial></select><button id=next>下一题</button><a id=link>实验图库 ↗</a></nav>
<nav id=clock></nav><div id=pics></div><article id=metrics></article><details><summary>如何读这张表</summary>
<p>左侧数字是修订后仍有预警的题数。默认优先展示修订前风险较高的题和画面。两幅图使用同一组、同一轮、同一题和同一实验时间，部分全景机位经授权调整。点击图片查看原始输入。黄框仅用于审阅。</p>
<p>可见比例为正常深度测试下的关键部件投影面积除以同机位单独渲染面积。玻璃等低透明度表面不作为硬遮挡。物体自身遮挡和出框需另看边界。变化是相邻特征掩膜并集内任一通道变化大于 10 的像素数。空间警戒值为 256 像素、短边 12 像素和可见比例 70%。局部变化小于 64 像素的区间不计入有效变化，连续过程至少需要两段。34、48 的固定碰板或接收轨单独检查可见性，运动检查针对球和小车。</p>
<p>“不足12”代表关键特征低于 12 像素，和旧版整组消隐口径不同。所有预警都需要结合任务解读，例如表针的面积很小但角度可能清楚。无预警只说明通过这些离线检查。未证明物理真实性、可解性或历史必要性。</p></details></section></main>
<script>
const rows=DATA,$=s=>document.getElementById(s),times=[0,1,2,3,5];let s=0,i=0,j=0
function scene(k){s=k;const r=rows[s];document.querySelectorAll('aside button').forEach((e,t)=>e.classList.toggle('on',t===s));$('title').textContent=r.scene+' · '+r.name+'　/　'+r.feature;$('info').textContent='无预警 '+r.before_clear+' → '+r.clear+' / 36　·　最低可见比例 '+Math.round(100*r.before_ratio)+'% → '+Math.round(100*r.ratio)+'%　·　'+(r.camera_revised==='1'?'本轮调整 Full':'本轮保留机位')+'　·　'+r.revision;$('trial').innerHTML=r.items.map((v,t)=>'<option value="'+t+'">'+v.key+'　'+(v.b.m.join(' / ')||'无预警')+'</option>').join('');$('link').href='../../gallery-52.html#'+r.scene+'-L2';trial(0)}
function trial(t){i=t;$('trial').value=i;const w=rows[s].items[i];const a=times.map((_,k)=>Math.min(...w.a.o.map(o=>Math.min(o.ratio[k],o.area[k]/256))));j=a.indexOf(Math.min(...a));draw()}
function draw(){const w=rows[s].items[i];$('clock').innerHTML=times.map((t,k)=>'<button class="'+(k===j?'on':'')+'" onclick="j='+k+';draw()">'+t+' 秒</button>').join('')+' <label><input type=checkbox id=mark onchange="draw()" '+($('mark')?.checked?'checked':'')+'> 标出关键特征</label>';
$('pics').innerHTML=['a','b'].map((tag,t)=>{const path=(t?'../':'../revision24/prior/')+'frames/'+w.key.split('-').join('/')+'/'+j+'.png',v=w[tag];return '<figure><figcaption>'+(t?'修订后':'修订前')+' · '+(v.m.join(' / ')||'无预警')+'</figcaption><div class=frame><a style="display:block;padding:0;border:0" target=_blank href="'+path+'"><img src="'+path+'"></a>'+(!$('mark').checked?'':v.o.map((o,k)=>{const [x,y,a,b]=o.box[j];return '<div class=rect style="pointer-events:none;left:'+x/5.12+'%;top:'+y/3.2+'%;width:'+a/5.12+'%;height:'+b/3.2+'%"><span>'+(k+1)+'</span></div>'}).join(''))+'</div></figure>'}).join('');
$('metrics').innerHTML='<table><tr><th>特征</th><th>可见像素 · 前 → 后</th><th>可见比例 · 前 → 后</th><th>修订后四段局部变化</th></tr>'+w.b.o.map((o,k)=>'<tr><td>'+(k+1)+'</td><td>'+w.a.o[k].area[j]+' → '+o.area[j]+'</td><td>'+Math.round(w.a.o[k].ratio[j]*100)+'% → '+Math.round(o.ratio[j]*100)+'%</td><td>'+o.delta.join(' · ')+'</td></tr>').join('')+'</table>'}
$('list').innerHTML=rows.map((r,k)=>'<button onclick="scene('+k+')"><small>'+(36-r.clear)+' 题</small>'+r.scene+' '+r.name+'</button>').join('');$('trial').onchange=e=>trial(+e.target.value);$('next').onclick=()=>trial((i+1)%36);scene(Math.max(0,Math.min(51,(+location.hash.slice(1)||1)-1)))
</script></html>"""
Path('review.html').write_text(page.replace('OLD',str(old)).replace('NEW',str(new)).replace('DATA',json.dumps(rows,ensure_ascii=False,separators=(',',':'))))
