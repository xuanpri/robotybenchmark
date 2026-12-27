import os,json,time,base64,hashlib,requests,concurrent.futures,re,sys
from pathlib import Path
jobs=json.loads(Path('design.json').read_text())
assert len(jobs)==48 and len(list(Path('frames').glob('*/*.png')))==288
base=os.environ.get('DMXAPI_BASE_URL','https://www.dmxapi.cn/v1').rstrip('/')
assert base=='https://www.dmxapi.cn/v1'
model='gpt-6.2-sol'
prompt='你在观察同一个烤箱。每次换两盘新面包，初始状态、加热参数随机变化，但物理规律固定。你只观察，不操作。根据开局第0、1、2、3秒的四张全景图，预测左盘还是右盘先达到参考金黄色，并估计先达到的那盘在该次开局后的第几秒达到参考色。左右按画面。每次从0秒重新计时。若提供了以往的完整实例和反馈，可以据此归纳规律。第一张为固定目标色样。'
def folder(j):return Path('frames')/f"{j['chain']}-{j['round']}"
def build(j,past):
 items=[prompt,Path('../gold3/gold.png')]
 for old,answer in past:
  items+=['过往实例，已结束。']+[folder(old)/f'{i}.png' for i in range(4)]
  items+=[f"当时回答 {answer}。实际先达到的是 {old['truth']}，时刻 {old['gold']:.2f} 秒。下面是当时先达到金黄色的全景。",folder(old)/'4.png']
 items+=['当前新题。按第0、1、2、3秒排列。']+[folder(j)/f'{i}.png' for i in range(4)]
 items+=['只输出方向和秒数，格式为 LEFT 或 RIGHT 后接空格和一个数字。']
 return items
sha=lambda b:hashlib.sha256(b).hexdigest()
def ask(mode,j,past):
 items=build(j,past)
 meta=[dict(file=str(x),sha=sha(x.read_bytes())) if isinstance(x,Path) else x for x in items]
 stem=Path(mode)/folder(j).name
 stem.parent.mkdir(exist_ok=True)
 inp=stem.with_suffix('.request.json');out=stem.with_suffix('.response.json')
 if inp.exists():assert json.loads(inp.read_text())==meta
 else:inp.write_text(json.dumps(meta,ensure_ascii=False,indent=1))
 if not out.exists():
  assert '--offline' not in sys.argv
  parts=[dict(type='input_image',image_url='data:image/png;base64,'+base64.b64encode(x.read_bytes()).decode()) if isinstance(x,Path) else dict(type='input_text',text=x) for x in items]
  client=requests.Session();client.trust_env=False
  for attempt in range(3):
   start=time.monotonic()
   r=client.post(base+'/responses',headers={'Authorization':'Bearer '+os.environ['DMXAPI_API_KEY']},json=dict(model=model,input=[dict(role='user',content=parts)],reasoning={'effort':'low'},max_output_tokens=1200,store=False),timeout=240,allow_redirects=False)
   elapsed=time.monotonic()-start
   if r.status_code==200:break
   print(stem,'HTTP',r.status_code,flush=True)
   if r.status_code not in [429,500,502,503,504] or attempt==2:raise RuntimeError(str(r.status_code))
   time.sleep(6*(attempt+1))
  d=r.json()
  answer=''.join(c.get('text','') for x in d.get('output',[]) for c in x.get('content',[]) if c.get('type')=='output_text').strip()
  out.write_text(json.dumps(dict(answer=answer,elapsed=elapsed,usage=d.get('usage'),requestHash=sha(inp.read_bytes()),model=d.get('model'),id=d.get('id'),status=d.get('status')),ensure_ascii=False))
 record=json.loads(out.read_text())
 assert record['requestHash']==sha(inp.read_bytes()) and record['model']==model and record['status']=='completed'
 print(stem,record['answer'][:40],round(record['elapsed'],1),flush=True)
 return record['answer']
def series(mode,c):
 past=[]
 for j in jobs:
  if j['chain']!=c:continue
  answer=ask(mode,j,past)
  if mode=='memory':past.append((j,answer))
if __name__=='__main__':
 # First six workers handle serial histories. Other workers start matched controls.
 with concurrent.futures.ThreadPoolExecutor(max_workers=8) as pool:
  futures=[pool.submit(series,m,c) for m in ['memory','control'] for c in range(1,7)]
  for f in futures:f.result()
