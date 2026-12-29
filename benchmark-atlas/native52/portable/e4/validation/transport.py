import ssl,http.server,threading,json,subprocess,zipfile,os,sys,hashlib,base64,csv,io
from pathlib import Path
with zipfile.ZipFile('atlas52-e4.zip') as z:
 d=json.loads(z.read('jobs.json'))
jobs=[j for j in d['jobs'] if j['scene']=='01']
calls=[];fail=True
class Handler(http.server.BaseHTTPRequestHandler):
 def log_message(self,*args):pass
 def do_POST(self):
  global fail
  assert self.headers['Authorization']=='Bearer fake-local-transport-key'
  data=json.loads(self.rfile.read(int(self.headers['Content-Length'])))
  responses=self.path.endswith('/responses')
  assert self.path in ('/v1/chat/completions','/v1/responses')
  assert set(data)=={'model','input' if responses else 'messages'}
  content=data['input' if responses else 'messages'][0]['content']
  j=jobs[len(calls)];group=j['group']; seq=[w for w in jobs if w['group']==group and w['chain']==j['chain'] and w['round']<=j['round']]
  paths=[p.replace('/full/','/limited/') if responses else p for w in seq for p in w['images']]
  texts=[c['text'] for c in content if 'text' in c]
  assert texts==[j['prompt'][0]]+['往题。','当时你的预测为 1 8。']*(j['round']-1)+['当前新题。',j['prompt'][1]]
  images=[c['image_url'] if responses else c['image_url']['url'] for c in content if 'image_url' in c]
  assert len(images)==5*j['round']==len(paths)
  for u,p in zip(images,paths):assert hashlib.sha256(base64.b64decode(u.split(',')[1])).hexdigest()==d['hashes'][p]
  if fail and len(calls)==5:
   fail=False
   self.send_error(429);return
  calls.append(j['id'])
  out={'output':[{'type':'message','content':[{'type':'output_text','text':'1 8'}]}]} if responses else {'choices':[{'message':{'content':'1 8'},'finish_reason':'stop'}]}
  body=json.dumps(out).encode()
  self.send_response(200);self.send_header('Content-Length',str(len(body)));self.end_headers();self.wfile.write(body)
server=http.server.HTTPServer(('127.0.0.1',0),Handler)
ctx=ssl.SSLContext(ssl.PROTOCOL_TLS_SERVER);ctx.load_cert_chain('cert.pem','key.pem')
server.socket=ctx.wrap_socket(server.socket,server_side=True)
threading.Thread(target=server.serve_forever,daemon=True).start()
os.environ.update(SSL_CERT_FILE=str(Path('cert.pem').resolve()),NO_PROXY='127.0.0.1',no_proxy='127.0.0.1')
for view in ('full','limited'):
 calls.clear()
 url='https://127.0.0.1:'+str(server.server_port)+('/v1/responses' if view=='limited' else '')
 def invoke():
  return subprocess.run([sys.executable,'-I','atlas52-e4.zip','--only01','--view',view],input=url+'\nlocal-fixture\nfake-local-transport-key\n',text=True,capture_output=True,timeout=90)
 if fail:
  r=invoke();assert r.returncode and len(calls)==5 and '429' in r.stderr,(r.stdout[-250:],r.stderr);print('429 saved',len(calls))
 r=invoke();assert r.returncode==0 and len(calls)==36,(r.stdout[-250:],r.stderr)
 r=invoke();assert r.returncode==0 and len(calls)==36
 print(view,len(calls),'TLS, image hashes, H1 and zero duplicate calls OK')
 f=next(Path('.').glob('results-'+view+'-*.zip'))
 with zipfile.ZipFile(f) as z:
  assert not any(b'fake-local-transport-key' in z.read(n) for n in z.namelist())
  assert json.loads(z.read('status.json'))['complete']
  if view=='full':assert b'429' in z.read('errors.jsonl')
server.shutdown()
