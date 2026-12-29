import json
for line in open('phaseD/logs/lens'):
 s,d=line.split(' ',1);a,b,c=json.loads(d)
 def r(x):return [round(j,2) for j in x]
 print(s,r(a[0][:3]),a[0][-1],r(a[1]),[r(x) for x in a[2]],'end',r(c[0][:3]),r(c[1]))
