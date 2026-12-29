from runhunt import *
jobs=[]
for sid in ['15','22','36','52']:
 for i in range(24):
  p=read(V/'params.json')[sid]
  if sid=='15':q=[6+i%3,6+i%3,.02,.5,2+i%2,3.4+(i//3%4)*.2,.1+i//12*.2]
  if sid=='22':q=[12+i%3,24+2*(i%3),.15,i%2,5,.061,.02*(1+i//6),-.04-(i//3%4)*.02]
  if sid=='36':q=[14+i%3,28+2*(i%3),2.3,.055+.005*(i//3),9+i%3]
  if sid=='52':q=[10+i%2,10+i%2,.45+.05*(i%3),.02+.01*(i//6),5,4+i%2*2,[-10,10,-8,8][i//6]]
  jobs.append((sid,q))
with concurrent.futures.ProcessPoolExecutor(16) as ex:list(ex.map(work,jobs))
