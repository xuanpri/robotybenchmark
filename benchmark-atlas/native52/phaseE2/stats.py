from pixels import *
tr=rows('phaseE2/trials.csv');pr=rows('phaseE2/pairs.csv');tm=rows('phaseE2/temporal.csv')
def sub(rr,sid,**kw):return [x for x in rr if x['id'][:2]==sid and all(x[k]==str(v) for k,v in kw.items())]
def count(rr,key):return sum(int(x[key]) for x in rr)
def stats(sid):
 a=sub(tr,sid,pool='base',p=1);b=sub(tr,sid,pool='cross',p=1);c=sub(tr,sid,pool='base',p=0);d=sub(pr,sid)
 return dict(id=sid,pattern=count(a,'any_pattern'),all_objects=count(a,'all_pattern'),normal_pattern=count(c,'any_pattern'),diagnostic=count(b,'any_pattern'),weak=sum(x['weak']!='[]' for x in d),mode_errors=count(sub(tr,sid),'mode_error'),**{k:count(d,k) for k in ['changed','disjoint','early_disjoint','plan_disjoint','time_disjoint']},**{pool+'_'+eye:count(sub(tm,sid,pool=pool,eye=eye),'correct') for pool in ('base','cross') for eye in ('full','limited')})
if __name__=='__main__':
 a=[stats(f'{s:02}') for s in range(1,53)]
 for r in a:print(*list(r.values())[:9],r['base_full'],r['base_limited'])
 print({k:count(a,k) for k in list(a[0])[5:]})
