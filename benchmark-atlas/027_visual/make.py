from pathlib import Path
s=Path('../036_visual/gallery.tpl').read_text()
s=s[:s.index(' end=plan.time+4')]+""" end=plan.time+3
 $('time').max=end;$('scheme').textContent='当前方案　'+plan.pick+' 号阀 · 第 '+plan.time+' 秒开始'
 $('record').href='review.html#'+g+'-'+idx
 const values=j.bots.map(b=>Room.moisture(b,end,j.p))
 const u=values[plan.pick-1]
 $('summary').textContent='最早成功方案为 '+j.winner+' 号阀、第 '+j.gold+' 秒开始。'+(plan.safe?(plan.time===j.gold?'最早成功。':'成功，晚 '+(plan.time-j.gold)+' 秒。'):'未通过。'+(u<=.49?'未到绿区。':u>=.57?'超过绿区。':'')+(u<Math.max(...values)?'所选读数并非最高。':''))
""" +s[s.index(" $('points').replaceChildren()"):]
for a,b in [('36-L2','27-L2'),('客厅清洁机避让','温室灌溉'),('clean36-visual','green27-visual'),('CLEANING ROBOTS','GREENHOUSE IRRIGATION'),('客厅推车避让','温室灌溉'),('观察横向清扫路线，选择左侧 I 或右侧 II 通道，找出最早可安全推行的 4 秒。','选择优先关闭的阀门，在关阀完成时让最高读数落入绿色区间。'),('清洁机数量','支路数量'),('三台','三路'),('两台','两路'),('速度分布','题目分布'),('随机速度','逐题随机'),('<option value="0">D0 · 固定速度</option>',''),('运动规则','水分变化'),('边界折返','持续进水'),('2 秒额外反向','先降后升'),('<option value="0">H0 · 无历史</option>',''),('<option value="2">H2 · 历史有答案</option>',''),('最早安全方案','最早成功方案'),('手动试走','手动关阀'),('出发秒数','开始关阀秒数'),('安全送达','关阀成功'),('净空不足','未通过'),('观察清扫','观察仪表'),('转向推车','走向阀箱'),("t<7?'横移选道'","t<6?'移至阀门'"),('推车通过','转动阀门'),(' 道 · ',' 号阀 · '),("'安全':'占用'","'成功':'失败'"),("[5,'选路'],[7,'就位'],[plan.time,'出发']","[5,'选阀'],[6,'就位'],[plan.time,'起转']"),("for(const k of [1,2])","for(let k=1;k<=j.n;k++)"),("k===1?'I 左':'II 右'","k+' 号阀'"),('let s=7','let s=6'),('repeat(10,','repeat(11,'),('第 5 秒选路，横移耗时 2 秒。清洁机圆心须始终在所选通道的安全带外。回放在首次违反净空规则时暂停，这不一定代表车体已接触。','第 5 秒选阀，移动 1 秒，转动阀门耗时 3 秒。表盘绿色区间为目标，选择的支路完成时还须读数最高。')]:s=s.replace(a,b)
Path('gallery.tpl').write_text(s)
s=Path('../036_visual/review.tpl').read_text()
s=s[:s.index('<h2>Full 的历史条件')]+'<p>H1 只提供同一序列的往题图像和模型自己的预测。D1 逐题随机。轮次之间的题目不同。</p>\n'+s[s.index('<h2 id="detail">'):]
s=s[:s.index('N2 / N3')]+ 'N2 / N3 分别为两条、三条支路。P0 持续进水，P1 先降后升。点击组名查看模型实际输入。'+s[s.index('</p>',s.index('N2 / N3')):]
s=s[:s.index("table('hist'")]+s[s.index("table('all'"):]
for a,b in [('36-L2','27-L2'),('客厅清洁机','温室灌溉'),('CLEANING ROBOTS','GREENHOUSE IRRIGATION'),('哪条通道最早可以安全推车？','什么时候开始关哪一个阀？'),('Full 24','Full 4'),('通道','阀门'),('最早出发','最早起转'),('安全通过','成功'),('最早且安全','最早成功'),('安全','成功'),('转向推车','转向阀门'),('看清洁机','看水分表'),('1/2','1/N'),('243 条','63 条'),('三种历史','不同条件')]:s=s.replace(a,b)
Path('review.tpl').write_text(s)
