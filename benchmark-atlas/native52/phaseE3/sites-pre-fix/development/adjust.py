from pathlib import Path
f=Path('kinetic.py')
s=f.read_text().replace('  return [q[\'time\']+(lag if q[\'time\']<threshold else -advance),q[\'side\']] if q else []',"""  if not q:return []
  # From the end of the latch the kinetic clock either waits, or
  # runs faster. Equal scaling preserves collision order and energy ratios.
  start=6.
  remaining=q['time']-start
  dwell=lag if q['time']<threshold else 0.
  speed=1. if dwell else remaining/(remaining-advance)
  return [start+dwell+remaining/speed,q['side'],dwell,speed]""")
s=s[:s.index(' if s==37 and len')] + s[s.index(' tau=a[0]'):]
s=s.replace('  q=x if scale else tau\n  d=lag if q<threshold else -advance','  d=lag if tau<threshold else -advance').replace('end,side=b','end,side=b[:2]')
s=s.replace(' @lru_cache(None)',""" if s==37:
  # One uninterrupted reservoir exchange before the first valve closes.
  # Integrate the initial reflux over [5,7], then redistribute the remaining flow.
  out=[];logs=[]
  for t in range(6,17):
   for k,order in enumerate(plans(s,len(a)),1):
    vol=sample(s,a,0,5);last=5;log=[]
    for j,i in enumerate(order):
     start=t+2*j;mid=start+1
     for l in order[j:]:
      if not j:vol[l]+=(sample(s,b,0,7)[l]-vol[l])+(mid-7)*b[l][1]
      else:vol[l]+=(mid-last)*b[l][1]*len(a)/(len(a)-j)
     if not .68<=vol[i]<=.905:break
     last=mid;log.append(['关阀重分流',i+1,start,start+2])
    else:out.append([t,k]);logs.append(log)
  return (out,logs) if trace else out
 @lru_cache(None)""").replace('if t<=5 and s!=37:', 'if t<=5:').replace('  if s==37:return sample(s,b,0,t)\n','')
f.write_text(s)
f=Path('design.py')
s=f.read_text().replace("  arrival=b[0] if event else q['time']\n  return lambda t:[arrival-t,q['side']]", """  # Residual free-flight phase and exit side, accounting for dwell.
  return lambda t:[q['time']-(6+max(0,t-6-b[2])*b[3] if event else t),q['side']]""")
s=s.replace(" if s==27:return lambda t:[1-(1-x)*math.exp(-(v-e)*t) for x,v,e in b]", """ if s==27:
  d=math.log((1-b[0][0])/(1-a[0][0]))/(a[0][1]-a[0][2])
  return lambda t:[1-(1-x)*math.exp(-(v-e)*(5+max(0,t-5-d*min(1,(t-5)/2)))) for x,v,e in a]""")
s=s.replace(' if s==37:return lambda t:sample(s,b,0,t)',""" if s==37:
  def reservoirs(t):
   if t>=7:return sample(37,b,0,t)
   return [x+(y-x)*(t-5)/2 for x,y in zip(sample(37,a,0,5),sample(37,b,0,7))]
  return reservoirs""")
s=s.replace(" if s==34:return lambda t:[t/b[0][0]]", """ if s==34:
  start=5/a[0][0]
  return lambda t:[start+(t-5)*(1-start)/(b[0][0]-5)]""")
f.write_text(s)
