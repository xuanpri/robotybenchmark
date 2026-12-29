import sys,glob
sys.path[:0]=['phaseA','phaseB']
from score import *
from audit import order
for p in sorted(glob.glob('phaseA/repair/??.json')):
 s=int(Path(p).stem);r=load('repair',s);q=summaries(r);v=valid('repair',s)
 direction=sum(bool(order(s,int(x['id'][4]),[o['centres'][0] for o in x['objects']])) for x in r)
 print(s,q['clear'],q['minimum'],q['ratio'],v,direction)
