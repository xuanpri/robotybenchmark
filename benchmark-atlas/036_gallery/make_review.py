from pathlib import Path
root=Path('../001_gallery/api')
s=(root/'review.tpl').read_text()
for a,b in [('01 · 烤箱预测实验','36-L2 · 客厅清洁机实验'),('01　·　OVEN TIMING','36-L2　·　CLEANING ROBOTS'),('哪一盘最先烤好？','哪条通道最早可以安全推车？'),('../index.html','gallery.html'),('造景审阅','三维 Gallery'),('盘号','通道'),('首熟时间','最早出发时间'),('备餐台','推车'),('烤箱','清洁机'),('首次金黄','最早出发'),('N2 / N3 为盘数，D0 固定题库，D1 随机参数，P0 膨胀，P1 变扁','N2 / N3 为清洁机数量，D0 固定各轨速度，D1 逐机随机速度，P0 常规折返，P1 在第 5 秒额外反向'),('1/N','1/2'),('g.slice(2)','g.slice(2,6)'),('D0 的第 9 题复用首题种子，N2 存在重复题。','每种运动条件共 9 道题。历史条件复用相同世界。'),('独立响应','有效响应'),('绝对误差\',\'输入记录','绝对误差\',\'安全通过\',\'输入记录'),("r.error.toFixed(2)+' s','<a", "r.error.toFixed(2)+' s',r.safe?'是':'否','<a"),('<h2>Full 前三组','<article>ANALYSIS_HERE</article><h2>Full 前三组'),('<select id="group">','<a id="replay">回放此题 ↗</a><select id="group">'),(" el('frames').replaceChildren()", " el('replay').href='gallery.html#'+g+'-'+i;el('frames').replaceChildren()"),("group.onchange=q.onchange=draw;draw()", """const [key,trial]=location.hash.slice(1).split('-')
if(ranks.some(r=>r.group===key)){group.value=key;q.value=trial;setTimeout(()=>el('detail').scrollIntoView(),100)}
group.onchange=q.onchange=draw;draw()"""),("'命中','校正分'","'通道命中','安全','最早且安全','校正分'"),("r.hits+'/9',r.adjusted","r.hits+'/9',sum(subset(r.group),'safe')+'/9',sum(subset(r.group),'exact')+'/9',r.adjusted")]:
 assert a in s,a
 s=s.replace(a,b)
Path('review.tpl').write_text(s)
s=(root/'report.py').read_text().replace("files[1:]","files").replace("{g[2:]}","{g[2:6]}").replace("assert 1<=r['pick']<=int(g[3])","assert 1<=r['pick']<=2 and 7<=r['time']<=15 and r['time'].is_integer()").replace('dict(total=len(a),','dict(total=len(a),safe=sum(r["safe"] for r in a),exact=sum(r["exact"] for r in a),').replace('if r[\'group\'].startswith(h)','if h in r[\'group\']').replace("['H0','H1','H2']","['H0','H1','H2','N2','N3','D0','D1','P0','P1']")
Path('report.py').write_text(s.split("Path('review.html')")[0]+"""Path('rows.json').write_text(json.dumps(rows))
from analysis36 import report
Path('review.html').write_text(Path('review.tpl').read_text().replace('DATA_HERE',payload).replace('ANALYSIS_HERE',report(rows)))
""")
