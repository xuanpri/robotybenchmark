import json
from pathlib import Path
def extract(p):
 s=Path(p).read_text().split('const worlds=',1)[1]
 d,j=json.JSONDecoder().raw_decode(s)
 rows,_=json.JSONDecoder().raw_decode(s,j+len(',rows='))
 return {k:v for k,v in d.items() if not k.startswith('01-')},[r for r in rows if r['ID']!='01']
for suffix in ('','-review'):
 a=extract('/tmp/oven-pre'+suffix+'.html')
 assert len(a[0])==1836 and a==extract('../../../gallery-52'+suffix+'.html')
 print('51 unchanged',suffix)
