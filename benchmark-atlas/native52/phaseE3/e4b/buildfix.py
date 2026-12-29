from pathlib import Path
def replace(file,a,b):
 f=Path(file);s=f.read_text();assert a in s,a;f.write_text(s.replace(a,b))
replace('scope.py',' if s==2 and',''' if s==7 and max(x)>.012:return 'forklift_approach'
 if s==17 and min(x)<-.15:return 'bridge_entrance'
 if s==41 and min(x)<-.44:return 'plume_range'
 if s==35 and (max(normal['frames'][-1])>.58 or max(x)>.31):return 'bottle_track'
 if s==46 and min(x)<.01:return 'domino_front'
 if s==52 and (min(x)<-.045 or max(x)>.26):return 'dye_elbow'
 if s==2 and''')
replace('scope.py',' if s==32:',""" if s==32:
  for w in b.values():
   t=w['valid'][0][0]
   for k,(_,_,h) in enumerate(w['a']):
    if abs(sin((t+1)*.62+h*6))<.095:return 'pickup_reversal'""")
replace('holdout.py',' f=sequence(s,a,p)',""" f=sequence(s,a,p)
 if p and s in (25,31):
  from engine import sample as positions
  # Independent clutch phase. A surge at 1 or a rollback at 2.
  ts=[0,2.65,2,3,5] if a[0][2]<.5 else [0,1,.25,3,5]
  f=[positions(s,a,0,t) for t in ts]
 if s==44:f=[[round(v,10) for v in row] for row in f]""")
replace('generate.py',' def candidate(j):',' def candidate(j,override=None):')
replace('generate.py','  a,draws=sample(s,r,dev)','  a,draws=sample(s,r,dev) if override is None else (override,1)')
replace('generate.py','  if s==15:',"""  if s in (25,31):flags['timing',0]=int(a[0][2]<.5)
  if s==15:""")
replace('generate.py',"3 if k[0]=='change' else 0","3 if k[0]=='change' else 4 if k[0]=='timing' else 0")
replace('generate.py',"9 if k[0]=='change' else","9 if k[0]=='change' else 5 if k[0]=='timing' else")
replace('generate.py','  res=milp',"""  if s==44:
   for t in (2,3,5):
    mask=np.array([int(i in twins and twins[i][1]==t) for i in range(len(bank))])
    mat=np.vstack([mat,mask]);low.append(4 if t!=5 else 0);high.append(4 if t!=5 else 0)
   for i,(k,t) in twins.items():
    if i>k:continue
    row=np.zeros(len(bank));row[i]=1;row[k]=-1
    mat=np.vstack([mat,row]);low.append(0);high.append(0)
  res=milp""")
replace('generate.py',' for j in range(12000):',""" twins={}
 if s==44:
  from twin import drawpair
  for k in range(4700):
   t=2+k%2
   pairdata=drawpair(seed*1000000+s*10000,k,t)
   if not pairdata:continue
   index=len(bank)
   for i,a in enumerate(pairdata):stats[candidate(2*k+i,a)]+=1
   if len(bank)==index+2 and all(not proj(bank[index][0][g])&proj(bank[index+1][0][g]) for g in groups):
    twins[index]=(index+1,t);twins[index+1]=(index,t)
   else:del bank[index:]
   if len(twins)>=80:break
  stats['twin_sets']=len(twins)//2
 for j in range(9400 if s==44 else 0,10000):""")
replace('generate.py','if len(bank) in (96,192,384,800)','if len(bank) in (96,192,384,800)')
replace('blind.py','     stock=[q',"""     from refine import robust,circular
     q['event']=mode
     if sid in ('25','31') or sid in ('15','17') and eye=='limited' or sid=='41' and eye=='full':
      if sid in ('25','31'):circular(int(sid),q)
      else:robust(int(sid),q)
      mode=q['event']
      from design import physics
      choices=physics(int(sid),q['fit'],mode,params[sid])
      if choices:q['start'],q['pick']=choices[0]
     stock=[q""")
replace('verify_seeds.py',"[V.parent/'r6/test'","[V.parent/'e4/test',V.parent/'r6/test'")
replace('verify_seeds.py','R5 and R6','R5, R6 and E4')
