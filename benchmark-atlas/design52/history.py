from pathlib import Path
import csv,json,statistics
rows=[]
for k,d in [('01','001_gallery/api'),('27','027_visual'),('36','036_visual')]:
 a=list(csv.DictReader(open('../'+d+'/predictions.csv',encoding='utf-8-sig')))
 for v in ['full','limited']:
  for g in ['H1N2D1P0','H1N2D1P1','H1N3D1P0','H1N3D1P1']:
   b=[r for r in a if r['view']==v and r['group']==g]
   rows.append(dict(scene=k,source=d+'/predictions.csv',view=v,group=g,n=len(b),hits=sum(int(r['hit']) for r in b) if b else '',mae=statistics.mean(float(r['error'])for r in b)if b else '',success=sum(int(r['safe'])for r in b)if b and k!='01' else '',status='historical' if b else 'not_run'))
with open('history.csv','w',encoding='utf-8-sig') as f:
 w=csv.DictWriter(f,fieldnames=rows[0]);w.writeheader();w.writerows(rows)
print([(k,sum(r['n'] for r in rows if r['scene']==k)) for k in ['01','27','36']])
