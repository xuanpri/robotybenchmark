from pathlib import Path
p=Path('phaseC/review.py')
s=p.read_text().replace('v2.3','v2.4').replace("s.counter?' · 同图异解'","P[s.scene]?' · 反例复测'").replace("pairs=read('verified.json')","pairs=read('verified.json')\nfor sid,v in read('regression.json').items():pairs[sid]['test']=v")
s=s[:s.index('if(p?.identical)')]+"""if(p)h+='<details class="warn"><summary>原同图反例复测 · 五帧均可区分</summary>不计入发布题。每帧变化超过 10 色阶的像素数为 '+p.test.delta.join('、')+'。下列方案按方案号 @ 启动秒数显示。'+['left','right'].map((k,j)=>'<h3>世界'+(j?'乙':'甲')+'</h3>预测 '+ans([p.test[k].predicted])+'　'+(p.test[k].exact?'命中最早解':'未命中最早解')+'<br>全部可行解 '+ans(p[k].valid)+pics(times.map((_,i)=>'aliases/'+s.scene+'/'+k+i+'.png'))).join('')+'<a href="verified.json">参数与图像摘要</a>　<a href="regression.json">读图预测</a></details>'
"""+s[s.index("if(r){h+="):]
p.write_text(s)
p=Path('phaseC/report.py')
s=p.read_text().replace('Full v2.3','Full v2.4').replace('未改题、场景、时间窗或评分器','仅调整 8 场实验设备及相关读图说明。时间窗、动力学、合法方案与评分规则保持不变')
s=s[:s.index('## 同图异解')]+'''## 原同图异解反例复测

原版 02、23、25、28 两侧没有共同可行解。20、21、24、31 两侧没有共同最早解。沿用 v2.3 的原始参数、选项与动作集，在新页面分别重绘左右两个世界。表中差异是五帧中最少的变化像素数，任一通道绝对差需超过 10。独立世界不计入 1,872 题。只对这八对已知反例下结论，不能据此排除其他反例或推断历史必要性。

[修改前的反例](../revision24/prior/phaseC/verified.json) · [复测输出](regression.json) · [前后看图](../phaseA/review.html)

|编号|设备改动|最少差异像素|两侧最早联合命中|发布题最早联合命中变化|发布题可行变化|
|---|---|---:|---:|---:|---:|
"""
before={r['scene']:r for r in table('../revision24/prior/phaseC/scenes')}
after={r['scene']:r for r in s}
notes=json.load(open('../revision24/notes.json'))
for k,v in sorted(json.load(open('regression.json')).items()):
    hits=sum(v[x]['exact'] for x in ('left','right'))
    a,b=before[k],after[k]
    body+=f"|[{k} {names[k]}](review.html#{k})|{notes[k]}|{min(v['delta'])}|{hits}/2|{a['exact']} → {b['exact']}|{a['success']} → {b['success']}|\\n"
body+="\\n场景与读图器同步更新，分数变化包含两方面影响。旧版全库最早联合命中 1,709 题，可行 1,765 题。剩余失误见逐题页筛选。\\n"
'''+s[s.index('body+="""\n## 读图方法'):]
s=s.replace('船只、旋转设备','双船交接从各自的升程尺独立读取吊点状态。旋转设备').replace('独立反例只验证信息不足','独立复测只检查已知歧义').replace('标注同图异解的场地可展开独立反例。发布题集与原始模型调用包未变。','标注反例复测的场地可展开左右两组图。').replace('python score.py && python verify.py && python review.py','python score.py && python verify.py && python regression.py && python review.py && python report.py').replace('python aliases.py 和 node aliases.mjs','node aliases.mjs 和 python regression.py，保留原 pairs.json')
p.write_text(s)
