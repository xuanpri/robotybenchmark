from evidence import *
import csv
names={r['ID']:r['场景'] for r in read('../design52/variables52.json')}
rows=[];stats=[];db={}
for sid,name in names.items():
 path=E/'results'/(sid+'.json')
 if not path.exists():continue
 data=read(path);items=[]
 for pool,uid,text,paths,obs,w,full in cases(sid):
  q=data[pool][uid];ans=(q['start'],q['pick']);early=sorted(proj(w,early=True))
  hit=ans in early
  root='../frames/' if pool=='base' else '../phaseA/d26/frames/'
  limited=os.path.relpath(paths[0].parent,E)+'/'
  items.append([pool,uid,root+uid.replace('-','/')+'/',limited,text,ans,early,hit])
  rows.append(dict(scene=sid,pool=pool,id=uid,earliest=int(hit),feasible=int(ans in opts(w)),prediction=ans,allowed=early,key=data['key'],folder=limited))
 a,b=[sum(r[-1] for r in items if r[0]==p) for p in ['base','cross']]
 stats.append(dict(scene=sid,name=name,base=a,cross=b,fail=56-a-b,passE1=int(a+b==56),camera='E1' if folder(sid,False).parent==E else 'D'))
 db[sid]=[name,a,b,items]
assert len(stats)==52 and len(rows)==2912
table(E/'scores.csv',rows);table(E/'scenes.csv',stats);table(E/'failures.csv',[r for r in rows if not r['earliest']] or rows[:0]) if any(not r['earliest'] for r in rows) else (E/'failures.csv').write_text('scene,pool,id\n')
(E/'review.html').write_text((E/'review.in').read_text().replace('__DATA__',json.dumps(db,ensure_ascii=False,separators=(',',':'))))
print('E1',*[sum(r[k] for r in stats) for k in ['passE1','base','cross','fail']])
