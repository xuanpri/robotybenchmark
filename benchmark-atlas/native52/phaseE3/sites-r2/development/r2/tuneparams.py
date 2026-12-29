import ast,json
p=json.load(open('../sites-pre-fix/params.json'))
for file in ['queue.log','tune2.log','gears.log','profiles.log']:
 for row in open(file):
  if row[3:6]=='(0,':p[row[:2]]=ast.literal_eval(row[3:])[1]
p['18']=[14,2,2,0,7,6]
json.dump(p,open('params.json','w'),indent=1,sort_keys=True)
p['15']=[6,6,.02,.625,-2,74,.725,2,.5,3.5,.25]
p['47']=[16,32,1,.25,-18,16,1,7,1/3]
p['25']=[1.3,-3,.8,.012]
p['52']=[11,11,.48,3,2.25,-50,.25,5,.03,6,-10]
json.dump(p,open('params.json','w'),indent=1,sort_keys=True)
