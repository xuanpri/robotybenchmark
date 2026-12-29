import sys,glob
sys.path[:0]=['phaseA','phaseB']
from score import *
from audit import order
for p in sorted(glob.glob('phaseA/v24/??.json')):
 s=int(Path(p).stem);r=load('v24',s);q=summaries(r);v=valid('v24',s)
 direction=sum(bool(order(s,int(x['id'][4]),[o['centres'][0] for o in x['objects']])) for x in r)
 print(s,q['clear'],q['minimum'],q['ratio'],v,direction)
