from common import *
from cycle import *
for s in sorted(cycle-{52}):
 for period,bins,a,spacing in {7:[(8,8,.43,0)],12:[(8,8,.43,0)],15:[(10,10,.45,.01),(11,11,.35,.01)],22:[(10,10,.21,.025)],29:[(10,10,.21,.025)],33:[(10,10,.21,.025)],36:[(14,14,2.2,0)],47:[(10,10,1,0)]}[s]:
  print(s,' '.join(','.join(str(t)+'/'+str(b) for t,b in simulate(s,[[9,.08,.5]]*2,[period,bins,a,0,0,0,0,0,spacing],k)) or '-' for k in range(bins)))
