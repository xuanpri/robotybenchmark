import json,ast
p={}
for file in ('t2','fine','scan','special'):
 for l in open(file+'.log'):
  sid,x=l.split(' ',1);x=ast.literal_eval(x)
  if x[0]==0 and (x[1]==0 or sid in ['26','51']):p[sid]=x[4]
p['37']=[12.3,5,3.2,0,1]
p['38']=[10,2.95,4]
p.update({'41':[12.55,7.7,7.5,.12],'42':[11,8.45,9.3,0],'43':[10.05,7.95,7.5,-.06],'44':[12.5,7.75,7.5,.12]})
print(len(p),sorted(set('%02d'%i for i in range(2,53))-p.keys()))
json.dump(p,open('params.json','w'),indent=1,sort_keys=True)
p.update({'07':[12,12,.18,9.25,1.75,120,.5,5,.02],'12':[14,28,.2,15.75,-3.5,-20,1,10,.02],
'22':[12,24,.15,18,1.25,20,.75,5,-.1],'29':[14,14,.15,12.5,2.25,90,1,3,.03],'33':[12,24,.15,7.5,1,-130,-.75,5,-.1],
'36':[13,26,1.8,.5,21,130,-.25,8,.05],'47':[11,22,1,.25,-18,16,1,7,1/3],'52':[10,10,.48,4,1.25,-10,-.5,5,.03,6]})
json.dump(p,open('params.json','w'),indent=1,sort_keys=True)
p['15']=[6,6,.02,.625,-2,74,.725,2,.5]
json.dump(p,open('params.json','w'),indent=1,sort_keys=True)
for s,tail in [('22',[1,.061,.04,-.10]),('29',[0,.07,-.12,.06]),('33',[0,.076,-.10,.04])]:p[s]=p[s][:8]+tail
json.dump(p,open('params.json','w'),indent=1,sort_keys=True)
