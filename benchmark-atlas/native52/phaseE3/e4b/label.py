from pathlib import Path
for d in ['reg','test']:
 p=Path(d+'/summary.html')
 if not p.exists():continue
 s=p.read_text()
 if 'id="switch6"' in s:continue
 if d=='reg':
  s=s.replace('R6 独立盲测','R6 原图回归').replace('独立盲测 · R6','原图回归 · R6').replace('渲染前按可行性和组内覆盖率选题，盲测后未补抽。','复用 R5 原始图像和种子，复测计时与碰撞求解。').replace('新题不计入开发集证书。','此页仅供回归诊断。')
  target='../test/summary.html';name='查看新种子盲测'
 else:
  target='../reg/summary.html';name='查看旧题回归'
 s=s.replace('</header>',f'<a id="switch6" href="{target}">{name}</a><a href="../timing.csv">计时精度</a></header>')
 s=s.replace("const grid=el('grid')","el('switch6').href=el('switch6').href.split('#')[0]+'#'+k;const grid=el('grid')")
 s=s.replace("const first=db[","if(!keys.some(failed)){el('fail').disabled=true;el('fail').textContent='无反例'}\nconst first=db[")
 p.write_text(s)
