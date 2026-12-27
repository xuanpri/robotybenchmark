import os,json,time,base64,hashlib,requests,concurrent.futures,re,sys
from pathlib import Path
jobs=json.loads(Path('design.json').read_text())
assert len(jobs)==40 and len(list(Path('frames').glob('*/*.png')))==200
base=os.environ.get('DMXAPI_BASE_URL','https://www.dmxapi.cn/v1').rstrip('/')
assert base=='https://www.dmxapi.cn/v1'
model='gpt-6.2-sol'
modes=['control','history','feedback']
prompt='你只观察同一台烤箱，不执行操作。五盘面包从画面左到右编号1至5。每题从0秒开始，五盘的初始熟度和加热参数分别随机变化，物理规律不变。每题四张全景图依次为第0、1、2、3秒。请独立报告两个预测：哪一盘最先达到参考金黄色；本题首次有面包达到参考金黄色是在开局后第几秒。两个指标分开评分。若有过去的实例，可据此归纳规律。第一张为固定目标色样。'
def folder(j):return Path('frames')/f"{j['chain']}-{j['round']}"
def build(j,past,mode):
 items=[prompt,Path('../../gold3/gold.png')]
 for old,answer in past:
  items+=['已结束的往题。']+[folder(old)/f'{i}.png' for i in range(4)]
  text=f"当时你的预测为 {answer}。"
  if mode=='feedback':text+=f"正确答案是第{old['answer']}盘，首次金黄时刻为{old['gold']:.2f}秒。"
  items.append(text)
 items+=['当前新题。']+[folder(j)/f'{i}.png' for i in range(4)]
 items+=['只输出两个数字，以空格分隔。第一个是盘号整数，第二个是秒数，可带小数，不加单位。']
 return items
sha=lambda b:hashlib.sha256(b).hexdigest()
def ask(mode,j,past):
 items=build(j,past,mode)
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
   r=client.post(base+'/responses',headers={'Authorization':'Bearer '+os.environ['DMXAPI_API_KEY']},json=dict(model=model,input=[dict(role='user',content=parts)],reasoning={'effort':'low'},max_output_tokens=1200,store=False),timeout=360,allow_redirects=False)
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
  if mode!='control':past.append((j,answer))
if __name__=='__main__':
 with concurrent.futures.ThreadPoolExecutor(max_workers=10) as pool:
  futures=[pool.submit(series,m,c) for c in range(1,6) for m in ['history','feedback','control']]
  for f in futures:f.result()
