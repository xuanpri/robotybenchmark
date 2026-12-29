import split_hunt as hunts,concurrent.futures
from split_hunt import *
def work(task):
 sid,p,n=task;os.environ["N"]=str(n);hunts.order=read(D/"order.json")[sid];hunt(sid,p)
jobs=[]
for sid in ['15','22','36','52']:
 for i in range(24):
  if sid=='15':q=[6,6,.02,.5,2,3.5,.25]
  if sid=='22':q=[12,24,.15,i//2%2,5+i%3,.061,.04,-.1]
  if sid=='36':q=[15,30,2.3,.075+.005*(i%3),10]
  if sid=='52':q=[10+i//2%2,10+i//2%2,.48,.03,5,6,-10]
  jobs.append((sid,q,2+i%2))
with concurrent.futures.ProcessPoolExecutor(12) as ex:list(ex.map(work,jobs))
