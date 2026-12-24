from pathlib import Path
from decimal import Decimal
import csv,json,hashlib,sys
from collections import Counter
from PIL import Image
read=lambda p:json.loads(Path(p).read_text())
sha=lambda b:hashlib.sha256(b).hexdigest()
filehash=lambda p:sha(Path(p).read_bytes())
ref=filehash('gold.png')
assert ref==filehash('../../gold3/gold.png')
results=[];requests=[];frames=0;prompts={};ids=set()
for l in [1,2]:
 cert=read(f'../audit/L{l}-certification.json')
 assert cert['eligibility']=='VISUAL_VALIDATED'
 for w in read(f'../audit/tree{l}.json')['worlds']:
  s=w['seed'];nodes={tuple(n['path']):n for n in w['nodes']}
  for v in ['full','limited']:
   p=Path(f'{l}-{s}-{v}')
   if not (p/'trace.json').exists():continue
   tr=read(p/'trace.json')
   if 'end' not in tr:continue
   assert tr['id']==p.name
   turns=tr['turns'];path=[];calls=0
   route=next((int(a['action'][-1]) for a in turns if a['action'].startswith('route')),0)
   audit={a['t']:a for a in read(f'../audit/{l}-{s}-{route}.json')}
   for i,f in enumerate(tr['frames']):
    png=p/f['file'];t=int(png.stem)
    assert filehash(png)==f['sha']
    node=nodes[tuple(path)]
    assert node['t']==t
    if node['status']!='running':continue
    assert sha(Image.open(png).convert('RGBA').tobytes())==audit[t][v[0]],png
    frames+=1
    a=turns[i] if i<len(turns) else None
    if len(node['legal'])>1:
     req=p/f'{t}.request.json';body=read(req);res=read(p/f'{t}.response.json')
     assert body['frames']==tr['frames'][:i+1] and body['reference']['sha']==ref
     assert body['reference']['file']=='../gold.png'
     assert res['requestHash']==filehash(req) and res['model']=='gpt-6.2-sol' and res['status']=='completed'
     assert res['id'] not in ids;ids.add(res['id'])
     assert prompts.setdefault(l,body['prompt'])==body['prompt']
     requests.append(res);calls+=1
     if a is None:
      assert tr['outcome']=='invalid_response';continue
     q=a['request'];assert q['simBefore']==q['simAfter']==t and q['identical'] and q['id']==res['id'] and q['answer']==res['answer']
     chosen={'LEFT':'route0','RIGHT':'route1','WAIT':'wait','TAKE':'execute'+str(route)}[res['answer']]
     assert chosen==a['action']
    else:assert not a['request']
    assert node['legal']==a['legal'] and a['action'] in a['legal'] and t==a['t']
    path.append(a['action']);assert nodes[tuple(path)]['t']==a['end']
   assert tr['end']==nodes[tuple(path)]['t']
   assert tr['outcome']==nodes[tuple(path)]['status'] or tr['outcome']=='invalid_response'
   k=int(w['wins'][0][0]);times=[int(x.split('@')[1]) for x in w['wins']]
   take=turns[-1]['t'] if path[-1].startswith('execute') else None
   ok=tr['outcome']=='success'
   assert ok==(f'{route}@{take}' in w['wins'])
   reason='成功' if ok else '无效回答' if tr['outcome']=='invalid_response' else '选错盘' if route!=k else '超时' if take is None else '过早' if take<min(times) else '过晚'
   results.append(dict(id=p.name,level=l,seed=s,view=v,expected='左右'[k],actual='左右'[route] if any(x.startswith('route') for x in path) else '—',window=f'{min(times)}–{max(times)}',take=take,end=tr['end'],reason=reason,calls=calls))
summary=dict(episodes=len(results),requests=len(requests),frames=frames,tokens=sum(r['usage']['total_tokens'] for r in requests),cost=str(sum(Decimal(r['usage']['cost'].strip('¥')) for r in requests)),maxWait=max([r['elapsed'] for r in requests] or [0]))
print(summary)
stats=[]
for l in [1,2]:
 for v in ['full','limited']:
  z=[r for r in results if r['level']==l and r['view']==v]
  row=[l,v,len(z),sum(r['actual']==r['expected'] for r in z),dict(Counter(r['reason'] for r in z)),[r['seed'] for r in z if r['reason']=='成功']]
  stats.append(row);print(row)
if '--partial' in sys.argv:sys.exit()
assert len(results)==32
Path('scores.json').write_text(json.dumps(dict(summary=summary,stats=stats,results=results),ensure_ascii=False,indent=2))
with open('scores.csv','w',encoding='utf-8-sig') as f:
 writer=csv.DictWriter(f,fieldnames=results[0]);writer.writeheader();writer.writerows(results)
