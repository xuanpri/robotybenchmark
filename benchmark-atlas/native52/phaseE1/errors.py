from evidence import *
import numpy as np
def show(sid,limit=2):
 data=read(E/'results'/(sid+'.json'));num=0;delta=[];offset=[]
 for pool,uid,_,_,_,w,_ in cases(sid):
  r=data[pool][uid];obs=np.array(r['observed']);real=np.array(w['frames'])[:4,:len(obs)].T
  if len(real)==len(obs):delta.extend(abs(obs-real))
  else:continue
  if (r['start'],r['pick']) in proj(w,early=True):continue
  num+=1
  if num<=limit:
   print(pool,uid,(r['start'],r['pick']),list(proj(w,early=True)),r['mode'])
   print('err*1000',np.round((obs-real)*1000,2).tolist())
   print('fit',np.round(r['fit'],5).tolist(),'true',np.round(w['a'],5).tolist())
 if num:print(sid,num,'med & p95',np.round(np.percentile(delta,[50,95],axis=0)*1000,2).tolist())
if __name__=='__main__':
 for s in sys.argv[1:]:show(s,int(os.getenv('NUM',2)))
