from hunts import *
import hunts,concurrent.futures
def work(task):
 sid,p=task;hunts.order=read(D/'order.json')[sid];hunt(sid,p)
if __name__=='__main__':
 jobs=[]
 for sid in ['15','22','29','36','47','52']:
  p=read(V/'params.json')[sid]
  for j in range(6):
   gap=p[8]
   if sid in ['36','47']:gap=[gap,.07,.1,.16,.23,.28][j]
   if sid in ['22','29']:gap=j%2
   jobs.append((sid,p[:3]+[gap,p[7]+[0,1,-1,2,-2,3][j],*p[9:]]))
 with concurrent.futures.ProcessPoolExecutor(12) as ex:list(ex.map(work,jobs))
