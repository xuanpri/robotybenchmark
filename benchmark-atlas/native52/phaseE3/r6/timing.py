"""Offline evaluation only. Compare coarse estimates to optical estimates on identical frames."""
from holdout import *
from audit import proj
from scope import sites6,envelope
import numpy as np
data=[];events=[]
for split in ['reg','test']:
 path=V/split
 if not (path/'pairs.csv').exists():continue
 for s in ('20','28','52'):
  d=read(path/f'base/{s}/worlds.json')
  for step in ('coarse','limited'):
   pred=read(path/(s+'-'+step+'.json'));mae=[];moment=[];hits=[];actual=[];height=[]
   assert len(pred)==36
   for uid,q in pred.items():
    sid,g,i=uid.split('-');w=d[g][int(i)];ans=q['answer']
    fit=np.array(q['fit']);a=np.array(w['a'])
    err=np.abs(fit[:,0]-a[:,0]);mae.extend(err);height.extend(abs(fit[:,2]-a[:,2]))
    t=w['valid'][0][0]
    delta=ans[0]-t
    moment.append(abs(delta));hits.append(int(tuple(ans) in proj(w,early=True) and q['event']==w['p']))
    actual.append(int(ans in w['valid']))
    events.append(dict(split=split,stage=step,id=uid,earliest=t,predicted=ans[0],plan=ans[1],signed_delta=delta,hit=hits[-1],feasible=actual[-1],arrival_error=err.tolist()))
   data.append(dict(split=split,site=s,stage=step,questions=len(hits),objects=len(mae),optical_eta_mae=np.mean(mae),optical_eta_p90=np.percentile(mae,90),equipment_mae=np.mean(height),decision_mae=np.mean(moment),exact=sum(hits),feasible=sum(actual)))
   print(split,s,step,round(np.mean(mae),6),round(np.mean(height),5),round(np.mean(moment),4),sum(hits),sum(actual))
save(V/'timing.csv',data);save(V/'timing-detail.csv',events)
prev=V.parent/'r5/test';out=[]
for r in rows(prev/'counterexamples.csv'):
 sid,n,i=r['id'].split('-')
 block={g:l[int(i)] for g,l in read(prev/f'base/{sid}/worlds.json').items()}
 checked=next(x for x in rows(V/'reg/pair-audit.csv') if x['id']==r['id'])
 out.append(dict(id=r['id'],original=r['checks'],after=checked['checks'],pass_on_original=checked['passes_all'],domain=envelope(int(sid),block) or '',evidence='reg/summary.html#'+r['id']))
assert len(out)==12
save(V/'previous.csv',out)
