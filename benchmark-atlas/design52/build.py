from pathlib import Path
import csv,json,itertools,shutil
root=Path('..')
def write(name,rows):
 with open(name,'w',encoding='utf-8-sig',newline='') as f:
  w=csv.DictWriter(f,fieldnames=rows[0]);w.writeheader();w.writerows(rows)
def load(path):return json.loads(path.read_text())
catalog={r['id']:r for r in load(root/'collection/inventory.json')}
qa={r['编号']:r for r in csv.DictReader(open(root/'qa/验收表.csv',encoding='utf-8-sig'))}
sites={r[0]:r for r in csv.reader(open(root/'qa/sites.tsv'),delimiter='\t')}
rows=[];plan=[];pilot='01 04 10 16 17 27 30 31 36 46'.split()
for i,r in enumerate(csv.DictReader(open('variables.tsv'),delimiter='\t'),1):
 k=r.pop('ID');assert k==f'{i:02}' and all(r.values()) and None not in r
 id=k+'-L2';base=catalog[id];w=load(root/f'qa/worlds/{id}.json');old=w['row'];opt=sites[k]
 assert w['id']==id and k+'-L1' in catalog
 actions='，'.join(a['name']+' '+str(a['elapsed']) for c,a in w['commands'].items() if c!='wait')
 stage='实验样例' if k in ['27','36'] else '旧预测版待改' if k=='01' else '待实现'
 evidence=f'qa/worlds/{id}.json'
 rec={'ID':k,'场景':base['name'],'主题':base['theme'],'批次':'Pilot' if k in pilot else '扩展','状态':stage,'原L2任务':old['Agent 必须做的决定'],'观察线索':old['遮挡前线索'],'隐藏过程':old['隐藏演化'],'视觉参照':opt[3],'接触检查':opt[4],**r,'原动作与已观测耗时（秒）':actions,'历史QA标记':qa[id]['标记'],'原证据':evidence}
 rows.append(rec)
 for n,p,v,c,t in itertools.product([2,3],[0,1],['full','limited'],range(1,4),range(1,4)):
  key=f'H1N{n}D1P{p}';chain=f'{k}-{key}-{v}-s{c}'
  plan.append(dict(trial_id=f'{chain}-r{t}',scene_id=k,level=id,group=key,view=v,chain=c,round=t,index=3*(t-1)+c-1,paired_world=f'{k}-{key}-s{c}-r{t}',base_draw=f'{k}-s{c}-r{t}',history_key=chain,status=stage))
assert len(rows)==52 and len(plan)==len({p['trial_id']for p in plan})==3744
write('variables52.csv',rows);write('plan.csv',plan)
Path('variables52.json').write_text(json.dumps(rows,indent=2,ensure_ascii=False))
Path('index.html').write_text(Path('page.tpl').read_text().replace('DATA_HERE',json.dumps(rows,ensure_ascii=False)))
for k in ('27','36'):
 src=root/f'0{k}_visual';d=Path('frozen')/k;d.mkdir(exist_ok=True,parents=True)
 for name in ['prompt.txt','protocol.md','preflight.log']:
  if (src/name).exists():shutil.copyfile(src/name,d/name)
 jobs={g:a for g,a in load(src/'design.json').items() if g[2:4]=='D1'}
 (d/'design.json').write_text(json.dumps(jobs))
 for name in ['full','optics']:
  for g in jobs:
   for i in range(9):
    out=d/name/g/str(i);out.mkdir(parents=True,exist_ok=True)
    for t in [0,1,2,3,5]:
     png=src/'frames'/name/g/str(i)/f'{t}.png'
     shutil.copyfile(png,out/png.name)
print('52 designs / 3744 planned / 144 frozen')
import base64
font=base64.b64encode(Path('ui.otf').read_bytes()).decode()
license=(root/'001_gallery/FONT-LICENSE.txt').read_text()
p=Path('index.html')
p.write_text(p.read_text().replace('</style>',"@font-face{font-family:DesignZH;src:url(data:font/otf;base64,"+font+");unicode-range:U+3000-9FFF,U+FF00-FFEF}body,button,select,input{font-family:DesignZH,system-ui,sans-serif!important}</style><!-- Noto Sans CJK SC "+license+" -->"))
