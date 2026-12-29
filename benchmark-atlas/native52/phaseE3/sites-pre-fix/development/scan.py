from tune import *
for sid in sys.argv[1:]:
 params=[[t,d,e] for d in (1.75,2,2.25,2.5,3,3.5,4,4.5,5,5.5,6) for e in (1.75,2,2.25,2.5,3,3.5,4,4.5,5,5.5,6) for t in range(7,18)]
 print(sid,rate(sid,params),flush=True)
