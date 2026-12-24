import os,json,base64,time,concurrent.futures,requests,sys,re,hashlib
from pathlib import Path
base=os.environ['DMXAPI_BASE_URL'].rstrip('/')
assert base=='https://www.dmxapi.cn/v1'
model='gpt-6.2-sol'
def ask(l,s,eye,k=None):
 route=k is None
 name=f'{l}-{s}-{eye}-'+('route' if route else 'time')
 out=Path('api/'+name+'.json')
 if out.exists():return json.loads(out.read_text())['decision']
 goal='左盘在取出时应刚好金黄。' if l==1 else '两盘加热速度不同。先选更早达到金黄的盘，在它刚好金黄时取出。左右以正对烤箱门为准。'
 prompt='你是厨房机器人。面包持续受热，颜色从浅逐渐变深。'+goal+'过生或过焦均失败。返回烤箱并取出固定耗时3秒，按完成时判定，最早第5秒开始取，必须在第32秒前或当秒完成。以下按时间顺序给出你实际看到的画面与已完成动作。'
 seq=[(0,'初始'),(1,'观察1秒'),(3,'走到备餐台2秒')]
 if not route:seq.extend([(4,'领取'+('右' if k else '左')+'侧手套1秒，选盘已锁定'),(5,'等待1秒')])
 question='现在选择要领取哪侧手套，耗时1秒，此后不能换盘。只输出 LEFT 或 RIGHT。' if route else '现在是第5秒。你决定从第几秒开始返回取盘？会先等待至指定时刻再立即出发，3秒后完成。只输出5至29之间的一个整数。'
 txt=lambda x:dict(type='input_text',text=x)
 parts=[txt(prompt)];hashes=[]
 for t,action in seq:
  raw=Path(f'images/{l}-{s}-{k or 0}-{t}-{eye}.png').read_bytes()
  hashes.append(hashlib.sha256(raw).hexdigest())
  parts.extend([txt(f'{t}秒 · {action}'),dict(type='input_image',image_url='data:image/png;base64,'+base64.b64encode(raw).decode())])
 parts.append(txt(question))
 start=time.time()
 client=requests.Session();client.trust_env=False
 r=client.post(base+'/responses',headers={'Authorization':'Bearer '+os.environ['DMXAPI_API_KEY']},json=dict(model=model,input=[dict(role='user',content=parts)],reasoning={'effort':'low'},max_output_tokens=1200,store=False),timeout=240,allow_redirects=False)
 if r.status_code!=200:
  print(name,r.status_code,r.text[:250].replace(os.environ['DMXAPI_API_KEY'],'***'),flush=True);raise ValueError(r.status_code)
 d=r.json()
 answer=''.join(c.get('text','') for x in d.get('output',[]) for c in x.get('content',[]) if c.get('type')=='output_text').strip()
 valid=re.fullmatch('LEFT|RIGHT' if route else '[5-9]|[12][0-9]',answer)
 val=(int(answer=='RIGHT') if route else int(answer)) if valid else None
 record=dict(base=base,model=model,returned=d.get('model'),id=d.get('id'),status=d.get('status'),usage=d.get('usage'),elapsed=time.time()-start,prompt=prompt,sequence=seq,hashes=hashes,question=question,answer=answer,decision=val)
 out.write_text(json.dumps(record,ensure_ascii=False,indent=2))
 print(name,d.get('model'),answer[:90],flush=True)
 assert re.fullmatch(model.replace('.','\\.')+r'(-\d{4}-\d\d-\d\d)?',d.get('model',''))
 return val
def trial(a):
 l,s,eye=a
 k=0 if l==1 else ask(*a)
 if k!=None:ask(*a,k)
jobs=[(l,s,v) for l,pair in [(1,[0,1]),(2,[0,2])] for s in pair for v in ['full','limited']]
trial(jobs[0])
if '--one' not in sys.argv:
 with concurrent.futures.ThreadPoolExecutor(3) as pool:list(pool.map(trial,jobs[1:]))
