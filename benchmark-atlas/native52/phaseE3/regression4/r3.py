from common import *
from collections import Counter
old=V.parent/'sites-r2'
target=sorted({'18'}|{r['id'] for r in rows(old/'shortcuts.csv') if '8' in (r['new_plan_max'],r['new_time_max'])})
def maxhit(ws,j):
 return max(Counter(x for w in ws for x in {q[j] for q in w['valid']}).values())
if __name__=='__main__':print(*target)
