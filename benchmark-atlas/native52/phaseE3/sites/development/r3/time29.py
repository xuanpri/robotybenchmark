from search import *
from cycle import phase,simulate
from collections import Counter
import ast
sid='29';data=loadsite(sid);s=29;memo={}
for file in ['hunt3.log','more.log']:
 for row in (V/file).read_text().splitlines():
  if not row.startswith('29 '):continue
  par=ast.literal_eval(row[3:])[1]
  for shift in range(3,12):
   par[7]=shift
   def calc(a,e):
    key=len(a),phase(s,a,e,par),par[10] if (a[0][1] if par[8] else sum(x[1] for x in a)/len(a))<par[9] else par[11]
    if key not in memo:memo[key]=physics(s,a,e,par)
    return memo[key]
   if validate(sid,data,calc)[0]:continue
   shifts=Counter(t-v[0][0] for g,ws in src('base',sid).items() if g.endswith('0') for w in ws for v in [calc(w['a'],0)] for t,b in calc(w['a'],1) if b==v[0][1])
   print(max(shifts.values()),par)
