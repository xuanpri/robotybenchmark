"""Classify the frozen counterexamples; never overwrite or relabel their original answers."""
from common import *
from audit import proj
from collections import Counter
import ast
old=V.parent/'sites/holdout'
def replay():
 dest=V/'counterexamples';index=rows(dest/'index.csv')
 result=[]; allscores=[]
 for sid in ['04','06','25','29','46']:
  worlds=read(old/'base'/sid/'worlds.json')
  assert worlds==read(V/'diagnose/base'/sid/'worlds.json')
  for eye in ('full','limited'):
   a,b=[read(d/f'{sid}-{eye}.json') for d in [old,V/'diagnose']]
   for u,q in a.items():
    w=worlds[u[3:9]][int(u[-1])]
    def hit(o):return o['event']==w['p'] and tuple(o['answer']) in proj(w,early=True)
    allscores.append(dict(id=u,eye=eye,n=w['n'],changed=sum(x!=y for x,y in zip(q['hashes'],b[u]['hashes'])),valid=int(bool(w['valid'])),old=int(hit(q)),isolated=int(hit(b[u]))))
 save(dest/'same-world.csv',allscores)
 for sid in ['04','06','25','29','46']:
  for eye in ('full','limited'):
   l=[q for q in allscores if q['id'].startswith(sid) and q['eye']==eye]
   print(sid,eye,*[sum(q[k] for q in l) for k in ('old','isolated','valid')],*[sum(q['changed'] for q in l if q['n']==n) for n in [2,3]])
 for item in index:
  u=item['id'];sid=u[:2];issues=ast.literal_eval(item['issue']);kind=item['type']
  action=[];detail=[];link=''
  if kind=='pair':
   _,n,i=u.split('-');j=int(i);link='../../sites/holdout/summary.html#'+u
   ws=read(old/'base'/sid/'worlds.json')
   a=ws['N3D1P0'][j]['a']
   if 'unsolved' in issues:action.append('拒收任一组无可行解的整组参数')
   if 'overlap' in issues:action.append('拒收存在共同成功动作的整组参数')
   if 'visibility' in issues:action.append('约束闸室初始水位并复测每个目标的可见像素')
   if any('mode' in x or 'fit' in x for x in issues):
    if sid in ['04','06','25','29','46']:
     q=[r for r in allscores if r['id'][0:5]==sid+'-N'+n and r['id'][-1]==i and r['valid']]
     action.append('隔离对象数量后同参重渲染')
     detail.append('同参复验命中 %d/%d'%(sum(x['isolated'] for x in q),len(q)))
    if sid in ['06','21','46','52'] and min(ws['N3D1P0'][j]['frames'][0])<-.08:action.append('初始行程超出校准范围，拒收')
    if sid=='46' and min(abs(x[0]-y[0]) for k,x in enumerate(a) for y in a[:k])<.25:action.append('抵达时间过近，拒收')
    action.append('按计时和速度扰动后的最早动作稳定性择样')
   if not detail:detail.append('原反例保留，检查新生成分布')
  elif kind=='group':
   link='../../sites/holdout/summary.html#'+sid+'-'+u[4]+'-0'
   action.append('整组成功动作投影，方案与时间均不得超过 7/9')
  else:
   link='../../sites/holdout/summary.html#'+sid+'-2-0'
   action.append('穷举统一平移并限制整场命中数')
  result.append(dict(**item,disposition='。'.join(action),replay='。'.join(detail),link=link))
 save(dest/'disposition.csv',result)
if __name__=='__main__':replay()
