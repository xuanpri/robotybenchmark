from pathlib import Path
p=Path('../../gallery.py')
s=Path('gallery-before.py.txt').read_text()
s=s.replace('assert all(len(x',"""e3=Path('native52/phaseE3/sites/gallery.json')
if e3.exists():
 items=json.loads(e3.read_bytes())
 assert {x['id'] for x in items}=={k for k in db if not k.startswith('01-')}
 for item in items:db[item['id']].update(item)
 for r in __import__('csv').DictReader(open(e3.with_name('scenes.csv'),encoding='utf-8-sig')):
  row=next(x for x in rows if x['ID']==r['id'])
  row['隐藏过程']=r['response']
assert all(len(x""")
s=s.replace(" Path(f'gallery-52{suffix}.html').write_text",''' if e3.exists():
  html=html.replace('实验图库 E2 R1','实验图库 E3').replace('</h1>','</h1><p><a href="native52/phaseE3/sites/review.html">E3 · 52 场地 · 936 对双视角与全部成功动作 ↗</a></p>',1)
  script=script.replace(" if(sid==='01'){\\n   el('r1Link')"," if(sid!=='01'){\\n   el('r1Link').href=el('r1Link').href.replace('phaseE2/r1/','phaseE3/sites/')\\n   el('r1Link').textContent='E3 · 同题四画面与动作窗口 ↗'\\n }else{\\n   el('r1Link')").replace(" if(sid==='01'){\\n   el('solution')"," {\\n   el('solution')").replace('?v=E2R1','?v=E3')
 Path(f'gallery-52{suffix}.html').write_text''')
p.write_text(s)
