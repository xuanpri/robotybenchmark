import json,math
for s in (27,36):
 d=json.load(open(f'../design52/frozen/{s}/design.json'))
 for ws in d.values():
  for w in ws:
   p=w['p']
   def val(t,a,b,e):
    if s==27:return 1-(1-a)*math.exp(-(b-e)*(2+abs(t-2) if p else t))
    return -1.82+4.82*(1-abs((a+b*(6+t if p and t<2 else 10-t if p else t))%2-1))
   w['a']=[(row+[0])[:3] for row in w['bots']]
   w['frames']=[[val(t,*row) for row in w['a']] for t in [0,1,2,3,5]]
   w['id']=s
 json.dump(d,open(f'worlds/{s}.json','w'))
