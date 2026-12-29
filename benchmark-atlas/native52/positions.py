import json,glob
for p in sorted(glob.glob('evidence/??.json')):
 a=json.load(open(p))
 if 'centres' not in a[0]:continue
 print(p[9:11],min(min(x['visible']) for x in a), ' '.join(str(x['centres']) for x in a if x['j']==x['i']==0 and x['g'][-1]=='0'))
