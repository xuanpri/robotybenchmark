"""Build the offline review index from the two sets of gallery frame probes."""
from pathlib import Path
from tempfile import NamedTemporaryFile
from collections import Counter
import json,csv
from base64 import b64encode
base=Path(__file__).resolve().parent
read=lambda p:json.loads((base/p).read_text())
design=read('../../collection/design.json')
notes={n:(grade,common,a,b) for n,grade,common,a,b in (s.split('|') for s in (base/'findings.txt').read_text().splitlines())}
oracles=read('oracles.json')
published=read('published.json')
previous=read('../gaps/previous-plans.json')
labels={'直':'可直读','弱':'需复看','缺':'设计缺口'}
def analyze(d):
    r=d['rows'];k=d['decision'];id=d['id']
    assert [x['k'] for x in r]==list(range(len(r))) and d['status']=='success'
    def active(x,eye):
        return [p for j,p in enumerate(x[eye]) if id[:2]!='41' or j==0 or oracles[id][0]['smoke'][x['k']][j-1]>0]
    def dim(x):
        v=active(x,'full')
        return min(v)<12 or sum(v)<32
    def seen(x):
        return any(x['limited']) or any(x.get('limitedProcess',[]))
    start=next((i for i in range(5,k+1) if not seen(r[i])),None)
    work=next((h['start']*4 for h in d['plan'] if h['action'] in ['act','left','right','execute0','execute1']),k)
    work=max(k,work)
    mid=[i for i in range(start or k,work+1) if seen(r[i])]
    signal=r[4].get('limitedSignal')
    return dict(n=len(r),at=k,work=work,blind=start,leak=d['boundary'],returns=mid,
        early=min(min(active(r[t],'limited')) for t in [0,4]),
        change=r[4]['limitedChange'],signal=signal,full=min(min(active(x,'full')) for x in r),
        weak=[x['k'] for x in r if dim(x)],weakToDecision=[x['k'] for x in r[:k+1] if dim(x)],
        weakest=min(range(len(r)),key=lambda i:min(active(r[i],'full'))),
        process=[x['k'] for x in r[:k+1] if min(x.get('fullProcess',[99]))<12],
        silent=[x['k'] for x in r[1:] if not x['fullDelta'] and not x['limitedDelta']])
data=[]
for row in design:
    id=row['设计 ID'];n=id[:2];l=int(id[-1]);grade,common,a,b=notes[n]
    d,old=[read(f'{folder}/{id}.json') for folder in ['final','frames']]
    now,prev=analyze(d),analyze(old)
    assert published[id]['end']==now['n']-1 and all((base/f'{folder}/{id}.webp').is_file() for folder in ('frames','final'))
    runs=oracles[id]
    assert [(h['start'],h['action']) for h in d['plan']]==[(t,x) for t,x,_ in runs[0]['plan']]
    assert [(h['start'],h['action']) for h in old['plan']]==[(h['start'],h['action']) for h in d['plan']]
    variants=len({tuple(x for _,x,_ in r['plan'] if x!='wait') for r in runs})
    data.append(dict(id=id,name=row['任务'],theme=row['主题'],goal=row['Agent 必须做的决定'],cue=row['遮挡前线索'],hidden=row['隐藏演化'],
        grade=labels[grade[l-1]],edit=common,note=a if l==1 else b,
        now=now,prev=prev,plan=runs[0]['plan'],previousPlan=previous.get(id),success=sum(r['status']=='success' for r in runs),variants=variants,
        pixels=[[x['full'],x['limited'],x.get('fullProcess'),x.get('limitedProcess')] for x in d['rows']],
        before=[[x['full'],x['limited']] for x in old['rows']]))
assert len(data)==104
def stats(s):
    group=[d[s] for d in data]
    return dict(ticks=sum(d['n'] for d in group),early=sum(d['early']<12 for d in group),
        low=sum(bool(d['weak']) for d in group),lowPre=sum(bool(d['weakToDecision']) for d in group),
        leak=sum(bool(d['leak']) for d in group),returns=sum(bool(d['returns']) for d in group),
        small=sum(bool(d['signal']) and min(d['signal'])<16 for d in group),
        measurable=sum(bool(d['signal']) for d in group),process=sum(bool(d['process']) for d in group))
summary=dict(grades=Counter(d['grade'] for d in data),worlds=sum(d['success'] for d in data),before=stats('prev'),after=stats('now'))
print(summary)
for d in data:
    m=d['now']
    if m['returns'] or m['weak'] or m['process'] or m['early']<12 or m['signal'] and min(m['signal'])<16:print(d['id'],m['returns'],m['weak'],m['process'],m['early'],m['signal'])
records=[{k:v for k,v in d.items() if k not in ('pixels','before')} for d in data]
(base/'summary.json').write_text(json.dumps(dict(summary=summary,levels=records),ensure_ascii=False,indent=1))
with (base/'audit.csv').open('w',encoding='utf-8-sig',newline='') as f:
    out=csv.writer(f)
    out.writerow(['设计 ID','任务','判断','决定','遮挡前线索','隐藏演化','复核或修订','画面判断','帧对','首个操作/s','操作前连续遮挡起点/s','首决策残留像素','早期最小像素','全程 Full 各组最小像素','Full 弱帧编号','遮挡后重现帧至操作','Oracle 成功/8','去等待命令序列数','实际动作','逐帧记录'])
    for d in data:
        m=d['now']
        out.writerow([d[k] for k in ['id','name','grade','goal','cue','hidden','edit','note']]+[m['n'],m['at']/4,None if not m['blind'] or m['returns'] else m['blind']/4,m['leak'],m['early'],m['full'],m['weak'],m['returns'],d['success'],d['variants'],' / '.join(f'{t}s {name}' for t,x,name in d['plan']),f"final/{d['id']}.json"])
page=(base/'template.html').read_text().replace('__DATA__',json.dumps(data,ensure_ascii=False,separators=(',',':')).replace('</','<\\/')).replace('__STATS__',json.dumps(summary,ensure_ascii=False))
page=page.replace('__FONT__',b64encode((base/'ui.otf').read_bytes()).decode())
# Reuse each archived gallery's actual camera and scene code, in isolated scopes.
# Only raise the review render resolution. The measured agent input stays unchanged.
import tarfile
def engine(source,name):
    assert source.startswith('var Atlas =') and source.count('512, 320')==3
    code=source[:source.index('  function button(name, fn)',source.index('  function load(it, seed, manual)'))]
    code=code.replace('var Atlas =','const '+name+' =',1).replace('512, 320','1280, 800')
    code=code.replace('c.width = 512;', 'c.width = 1280;').replace('c.height = 320;', 'c.height = 800;')
    code+="""
    return (id,t)=>{
      if(!run || item.id!==id){
        run?.dispose();run=null
        item=inventory_default.find(i=>i.id===id)
        run=load(item,0,false)
      }
      const pair=run.draw(t)
      if(pair){copy('full',pair[0]);copy('limited',pair[1])}
    }
  })();
"""
    code+=source[source.index('/*! Bundled license information:'):]
    return code.replace('</script','<\\/script')
with tarfile.open(base/'before.tar') as archive:
    original=archive.extractfile('collection/app.bundle').read().decode()
current=(base/'../../collection/app.bundle').read_text()
page=page.replace('__ENGINES__',engine(original,'renderOld')+'\n'+engine(current,'renderNew'))
# Keep the original WebP sheets byte-for-byte. Stream inert data blocks so the
# browser only has to decode the selected timeline, even when opened on its own.
head,tail=page.split('<!-- preview sheets -->')
with NamedTemporaryFile(dir=base.parent,delete=False) as f:
    out=Path(f.name)
    f.write(head.encode())
    for record in data:
        for folder in ('frames','final'):
            id=record['id']
            f.write(f'<script type="application/octet-stream" id="{folder}-{id}">'.encode())
            f.write(b64encode((base/f'{folder}/{id}.webp').read_bytes()))
            f.write(b'</script>\n')
    f.write(tail.encode())
out.chmod(0o644)
out.replace(base.parent/'02-logic.html')
