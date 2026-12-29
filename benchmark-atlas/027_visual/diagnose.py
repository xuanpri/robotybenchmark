from experiment import *
from design import value
import csv
def diagnose(rows):
 out=[]
 for r in rows:
  j=jobs[r['group'][2:]][(r['round']-1)*3+r['chain']-1]
  t=5 if r['view']=='full' else 3
  def vals(s):return [value(b,s,j['p']) for b in j['bots']]
  now=vals(t);last=vals(t- (2 if t==5 else 1))
  rate=[(a-b)/(2 if t==5 else 1) for a,b in zip(now,last)]
  pred=next(((s,1+a.index(max(a))) for s in range(6,16) if .49<max(a:=[u+v*(s+3-t) for u,v in zip(now,rate)])<.57),None)
  end=vals(r['time']+3);x=end[r['pick']-1]
  assert int(.49<x<.57 and x==max(end))==r['safe']
  out.append(dict(view=r['view'],group=r['group'],round=r['round'],chain=r['chain'],at_finish=x,below=x<=.49,highest=x==max(end),last_hit=1+now.index(max(now))==r['winner'],linear_time=pred[0] if pred else None,linear_valve=pred[1] if pred else None,linear_hit=bool(pred and pred[1]==r['winner']),linear_success=bool(pred and list(pred) in j['valid']),same=pred==(r['time'],r['pick']),early=r['gold']-r['time']))
 return out
if __name__=='__main__':
 a=diagnose([r for g in groups for r in scores('full',g)])
 print([(k,sum(r[k]for r in a)) for k in ['below','highest','last_hit','linear_hit','linear_success','same','early']])
 print([r['linear_time']for r in a])
