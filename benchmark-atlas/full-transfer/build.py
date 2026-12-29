from pathlib import Path
import os,json,zipfile,hashlib
os.chdir(Path(__file__).resolve().parent)
D=Path('../design52')
jobs=[]
files={}
def add(scene,group,i,w,prompt,paths):
    assert w['valid'] and min(w['valid'])==w['valid'][0]
    names=[]
    for p in paths:
        name=str(p).split('frozen/')[-1]
        files[name]=p
        names.append(name)
    jobs.append(dict(id=f'{scene}-{group}-{i}',scene=scene,group=group,chain=i%3+1,round=i//3+1,world=w.get('seed',i),repeat=scene=='01' and i==8,prompt=prompt,images=names,valid=w['valid']))
oven=json.loads(Path('oven/worlds.json').read_text())
qa=json.loads(Path('../qa/worlds/01-L2.json').read_text())
for w,q in zip(oven,qa['worlds']):
    assert w['seed']==q['seed'] and w['valid']==sorted([[len(a),int(a[2][-1])+1] for a in q['wins']])
for i,s in enumerate([0,3,2,7,4,5,6,1,0]):
    add('01','Gallery-L2',i,oven[s],['你在厨房负责取出烤盘。画面中左盘为1，右盘为2。每题依次给出开局第0、1、2、3秒的画面。第3秒在备餐台选定一盘，不可改选。到位耗时1秒，可在第5至29秒的任一整数秒开始抽盘，抽盘耗时3秒。完成时所选面包须处于金黄窗口，且熟度不低于另一盘。请预测最早能成功的盘号和开始抽盘的秒数。','只输出两个整数，以空格分隔，依次为盘号、开始抽盘的秒数。'],[Path(f'oven/{s}-{t}.png') for t in range(4)])
for scene in ['27','36']:
    root=D/'frozen'/scene
    for g,ws in json.loads((root/'design.json').read_text()).items():
        for i,w in enumerate(ws):
            assert w['index']==i and [w['gold'],w['winner']]==w['valid'][0]
            add(scene,g,i,w,(root/'prompt.txt').read_text().splitlines(),[root/'full'/g/str(i)/f'{t}.png' for t in [0,1,2,3,5]])
assert len(jobs)==81 and len(files)==392
with zipfile.ZipFile('../atlas-full.zip','w') as z:
    hashes={}
    for name,p in files.items():
        b=p.read_bytes()
        assert b.startswith(b'\x89PNG')
        hashes[name]=hashlib.sha256(b).hexdigest()
        z.writestr(name,b)
    z.writestr('jobs.json',json.dumps(dict(jobs=jobs,hashes=hashes),ensure_ascii=False))
    for p in [Path('__main__.py'),Path('README-atlas-full.md'),Path('oven/worlds.json'),D/'variables52.csv',D/'variables52.json',D/'protocol.md',D/'plan.csv',*list((D/'rules').glob('*.md'))]:
        z.write(p,str(p).removeprefix('../'),compress_type=zipfile.ZIP_DEFLATED)
    for scene in ['27','36']:
        z.write(D/'frozen'/scene/'design.json',scene+'/design.json')
