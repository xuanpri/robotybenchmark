from tune import *
for sid in sys.argv[1:]:
 params=[[t,d,e] for d in [1.6,1.8,2,2.1,2.25,2.4,2.5,2.75,3,3.25,3.5,4,4.5,5] for e in [1.6,1.8,2,2.1,2.25,2.4,2.5,2.75,3,3.25,3.5,4,4.5,5] for t in range(7,17)]
 print(sid,rate(sid,params),flush=True)
