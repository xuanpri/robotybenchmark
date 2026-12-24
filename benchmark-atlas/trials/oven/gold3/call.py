import requests,os,sys,json,time,base64,hashlib
from pathlib import Path
base=os.environ['DMXAPI_BASE_URL'].rstrip('/')
assert base=='https://www.dmxapi.cn/v1'
name=Path(sys.argv[1]);req=json.loads(name.read_text())
parts=[]
for f in [req['reference'],*req['frames']]:
 raw=(name.parent/f['file']).read_bytes()
 assert hashlib.sha256(raw).hexdigest()==f['sha']
 parts.extend([dict(type='input_text',text=f['label']),dict(type='input_image',image_url='data:image/png;base64,'+base64.b64encode(raw).decode())])
parts.insert(0,dict(type='input_text',text=req['prompt']))
parts.append(dict(type='input_text',text=req['question']))
client=requests.Session();client.trust_env=False
start=time.monotonic()
r=client.post(base+'/responses',headers={'Authorization':'Bearer '+os.environ['DMXAPI_API_KEY']},json=dict(model='gpt-6.2-sol',input=[dict(role='user',content=parts)],reasoning={'effort':'low'},max_output_tokens=1200,store=False),timeout=240,allow_redirects=False)
if r.status_code!=200:sys.exit('HTTP '+str(r.status_code))
d=r.json()
answer=''.join(c.get('text','') for x in d.get('output',[]) for c in x.get('content',[]) if c.get('type')=='output_text').strip()
print(json.dumps(dict(answer=answer,elapsed=time.monotonic()-start,usage=d.get('usage'),requestHash=hashlib.sha256(name.read_bytes()).hexdigest(),model=d.get('model'),id=d.get('id'),status=d.get('status'))))
