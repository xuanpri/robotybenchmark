import json,sys
for i in sys.argv[2:]:
 r=json.load(open('phaseA/'+sys.argv[1]+'/'+i+'.json'))
 for k in range(max(len(v['objects']) for v in r)):
  a=[(x['objects'][k],x['id']) for x in r if k<len(x['objects'])]
  v,y=min(a,key=lambda x:min(x[0]['ratio']));j=v['ratio'].index(min(v['ratio']))
  print(i,k,y[3:],j,v['ratio'][j],v['box'][j],min(z['travel'] for z,_ in a), min(round(max(o[1] for o in z['centres'] if o)-min(o[1] for o in z['centres'] if o),2) for z,_ in a if all(z['centres'])))
