import os,json,time,base64,hashlib,requests,concurrent.futures,re,sys,itertools,statistics
from pathlib import Path
jobs=json.loads(Path('design.json').read_text())
groups=['H'+str(i)+k for i in [1] for k in sorted(jobs)]
times=[0,1,2,3,5]
base=os.environ.get('DMXAPI_BASE_URL','https://www.dmxapi.cn/v1').rstrip('/')
assert base=='https://www.dmxapi.cn/v1'
model='gpt-6.2-sol'
def folder(j):return Path('frames')/j['view']/j['key']/str(j['index'])
def job(view,g,i):return dict(view=view,key=g[2:],**jobs[g[2:]][i])
def build(j,past,mode):
 prompt='你在温室中负责灌溉，只能优先关闭一个阀门。水分表与下方阀门一一对应，从左至右编号。每题依次提供开局第0、1、2、3、5秒的画面。第5秒选择阀门，移到该阀耗时1秒，可在第6至15秒的任一整数秒开始关阀，操作耗时3秒。完成时，所选表的指针中心线必须在绿色区间内，且该表读数在所有表中最高。请找出最早能成功的阀门编号和开始关阀的秒数。'
 items=[prompt]
 for old,answer in past:
  items+=['往题。']+[folder(old)/f'{i}.png' for i in times]
  assert re.fullmatch(r"[123]\s+(?:[6-9]|1[0-5])",answer)
  items.append(f"当时你的预测为 {answer}。")
 return items+['当前新题。']+[folder(j)/f'{i}.png' for i in times]+['只输出两个整数，以空格分隔，依次为阀门编号、开始关阀的秒数。']
def stemof(j,mode):return Path(j['view'])/(mode+j['key'])/str(j['index'])
sha=lambda b:hashlib.sha256(b).hexdigest()
def ask(mode,j,past):
 items=build(j,past,mode)
 meta=[dict(file=str(x),sha=sha(x.read_bytes())) if isinstance(x,Path) else x for x in items]
 stem=stemof(j,mode)
 stem.parent.mkdir(parents=True,exist_ok=True)
 inp=stem.with_suffix('.request.json');out=stem.with_suffix('.response.json')
 if inp.exists():assert json.loads(inp.read_text())==meta
 else:inp.write_text(json.dumps(meta,ensure_ascii=False,indent=1))
 if not out.exists():
  assert '--offline' not in sys.argv
  parts=[dict(type='input_image',image_url='data:image/png;base64,'+base64.b64encode(x.read_bytes()).decode()) if isinstance(x,Path) else dict(type='input_text',text=x) for x in items]
  client=requests.Session();client.trust_env=False
  for attempt in range(3):
   start=time.monotonic()
   r=client.post(base+'/responses',headers={'Authorization':'Bearer '+os.environ['DMXAPI_API_KEY']},json=dict(model=model,input=[dict(role='user',content=parts)],reasoning={'effort':'low'},max_output_tokens=1200,store=False),timeout=360,allow_redirects=False)
   elapsed=time.monotonic()-start
   if r.status_code==200:break
   print(stem,'HTTP',r.status_code,flush=True)
   if r.status_code not in [429,500,502,503,504] or attempt==2:raise RuntimeError(str(r.status_code))
   time.sleep(6*(attempt+1))
  d=r.json()
  stem.with_suffix('.raw.json').write_text(json.dumps(d,ensure_ascii=False))
  answer=''.join(c.get('text','') for x in d.get('output',[]) for c in x.get('content',[]) if c.get('type')=='output_text').strip()
  out.write_text(json.dumps(dict(answer=answer,elapsed=elapsed,usage=d.get('usage'),requestHash=sha(inp.read_bytes()),model=d.get('model'),id=d.get('id'),status=d.get('status')),ensure_ascii=False))
 record=json.loads(out.read_text())
 assert record['requestHash']==sha(inp.read_bytes()) and record['model']==model and record['status']=='completed'
 print(stem,record['answer'][:40],round(record['elapsed'],1),flush=True)
 return record['answer']
def series(view,g,c):
 past=[]
 for i in range(c,9,3):
  j=job(view,g,i)
  answer=ask(g[:2],j,past)
  if g[:2]!='H0':past.append((j,answer))
def scores(view,g):
 rows=[]
 for i in range(9):
  j=job(view,g,i)
  record=json.loads(stemof(j,g[:2]).with_suffix('.response.json').read_text())
  m=re.fullmatch(r'(\d+)\s+(\d+(?:\.\d+)?)',record['answer'])
  if not m:raise ValueError(record['answer'])
  num,t=int(m[1]),float(m[2])
  rows.append(dict(safe=int([t,num] in j['valid']),exact=int([t,num]==j['valid'][0]),view=view,group=g,round=i//3+1,chain=i%3+1,pick=num,time=t,winner=j['winner'],gold=j['gold'],hit=int(num==j['winner']),error=abs(t-j['gold']),elapsed=record['elapsed'],cost=record['usage'].get('cost')))
 return rows
def rank():
 table=[]
 for g in groups:
  rows=scores('full',g)
  hits=sum(r['hit'] for r in rows)
  n=int(g[3])
  table.append(dict(group=g,hits=hits,adjusted=round((hits*n-9)/(9*(n-1)),10),mae=statistics.mean(r['error'] for r in rows)))
 for r in table:
  for k,s in [('adjusted',-1),('mae',1)]:
   r[k+'Rank']=1+sum(1 if s*a[k]<s*r[k] else .5 if a[k]==r[k] and a!=r else 0 for a in table)
  r['rankMean']=(r['adjustedRank']+r['maeRank'])/2
 return sorted(table,key=lambda r:(r['rankMean'],r['mae'],-r['adjusted'],r['group']))
def freeze():
 table=rank()
 top=[a['group'] for a in table[:3]]
 for name,data in [('ranking',table),('top3',top)]:
  path=Path(name+'.json')
  if path.exists():assert json.loads(path.read_text())==data
  else:path.write_text(json.dumps(data,indent=2))
 print(top)
 return top
if __name__=='__main__':
 view=sys.argv[1]
 assert view in ('full','limited')
 selected=groups if view=='full' else freeze()
 for g in selected:
  for i in range(9):
   j=job(view,g,i)
   assert j['gold']>5 and all((folder(j)/f'{t}.png').stat().st_size>1000 for t in times)
 with concurrent.futures.ThreadPoolExecutor(max_workers=12) as pool:
  futures=[pool.submit(series,view,g,c) for c in range(3) for g in selected]
  for f in futures:f.result()
 freeze()
