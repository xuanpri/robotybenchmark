"""Python 3.10+. Direct HTTPS only on explicit live runs."""
import platform, argparse, base64, csv, hashlib, json, os, re, statistics, sys, time, urllib.request, urllib.error, zipfile
from pathlib import Path
from collections import defaultdict
from datetime import datetime,timezone
os.chdir(Path(__file__).resolve().parent)
def need(test,msg):
 if not test: raise SystemExit(msg)
def read(p):return json.loads(Path(p).read_text(encoding='utf8'))
def dump(x):return json.dumps(x,ensure_ascii=False,sort_keys=True).encode()
def sha(b):return hashlib.sha256(b).hexdigest()
def save(p,x):
 tmp=p.with_suffix('.tmp');tmp.write_bytes(dump(x));tmp.replace(p)
def csvwrite(p,rows):
 with open(p,'w',encoding='utf-8-sig',newline='') as f:
  if rows:
   w=csv.DictWriter(f,fieldnames=rows[0]);w.writeheader();w.writerows(rows)
def utc():return datetime.now(timezone.utc).isoformat()
def verify():
 for name,digest in read('manifest.json').items():
  need(Path(name).is_file() and sha(Path(name).read_bytes())==digest,'Missing or changed: '+name)
plans=list(csv.DictReader(open('plan.csv',encoding='utf-8-sig')))
available=['27','36']
def select(ids):
 want=sorted(set(ids.split(','))) if ids!='all' else sorted({p['scene_id'] for p in plans})
 missing=sorted(set(want)-set(available))
 need(not missing,'No approved input adapter for '+','.join(missing)+'; no requests sent.')
 return [p for p in plans if p['scene_id'] in want]
def setup(r):
 k=r['scene_id'];d=Path('frozen')/k
 j=read(d/'design.json')[r['group'][2:]][int(r['index'])]
 text=(d/'prompt.txt').read_text(encoding='utf8').splitlines()
 return j,text,[d/('optics' if r['view']=='limited' else 'full')/r['group'][2:]/r['index']/f'{t}.png' for t in (0,1,2,3,5)]
def prepare(r,h):
 j,text,images=setup(r)
 parts=[text[0]]
 for files,a in h:parts+=['往题。',*files,'当时你的预测为 '+a+'。']
 parts+=['当前新题。',*images,text[1]]
 meta=[{'path':str(x),'sha256':sha(x.read_bytes())} if isinstance(x,Path) else x for x in parts]
 need(len(h)==int(r['round'])-1 and not re.search('正确答案|折返|反向|蒸散|速度|相位|[0-9]米|%', ''.join(x for x in parts if isinstance(x,str))),'Input audit failed')
 return j,images,parts,meta
def parse(r,a):
 m=re.fullmatch(r'(\d{1,2})\s+(\d{1,2})',a)
 if not m:return
 k,t=map(int,m.groups());v=r['scene_id']=='27'
 if 1<=k<=(int(r['group'][3]) if v else 2) and (6 if v else 7)<=t<=15:return k,t
class NoRedirect(urllib.request.HTTPRedirectHandler):
 def redirect_request(self,*args):return None
def ask(config,parts,key):
 items=[{'type':'input_image','image_url':'data:image/png;base64,'+base64.b64encode(x.read_bytes()).decode()} if isinstance(x,Path) else {'type':'input_text','text':x} for x in parts]
 data=dict(model=config['model'],input=[dict(role='user',content=items)],reasoning={'effort':'low'},max_output_tokens=1200,store=False)
 req=urllib.request.Request(config['base']+'/responses',data=dump(data),headers={'Authorization':'Bearer '+key,'Content-Type':'application/json'})
 with urllib.request.build_opener(urllib.request.ProxyHandler({}),NoRedirect).open(req,timeout=360) as resp:return json.load(resp)
def process(folder,config,mode,limit=0):
 seq=select(config['ids']);hist=defaultdict(list);blocked=set();scores=[];pairs={};calls=0
 ids={r['trial_id'] for r in seq}
 need(not {p.stem for p in folder.glob('*.json') if p.name not in ('config.json','status.json')}-ids,'Unexpected response files')
 for r in seq:
  tid=r['trial_id'];chain=r['history_key'];h=hist[chain];p=folder/(tid+'.json')
  if chain in blocked:
   need(not p.exists(),'Unexpected history continuation '+tid);continue
  j,images,parts,meta=prepare(r,h)
  if mode=='dry':
   need([j['gold'],j['winner']]==j['valid'][0],tid)
   h.append((images,'1 7'));continue
  digest=sha(dump([config,tid,meta]))
  if not p.exists():
   if mode=='audit':
    blocked.add(chain);continue
   if limit and calls>=limit:break
   start=time.monotonic();when=utc()
   try:resp=ask(config,parts,os.environ['ATLAS_API_KEY'])
   except (OSError,ValueError) as e:
    code=getattr(e,'code',None)
    with (folder/'errors.jsonl').open('ab') as f:f.write(dump(dict(id=tid,at=when,error=type(e).__name__,code=code,request_hash=digest))+b'\n')
    print(tid,'transport error',type(e).__name__,code,file=sys.stderr)
    raise SystemExit(75 if code in [None,429,500,502,503,504] else 1)
   calls+=1
   save(p,dict(id=tid,request_hash=digest,items=meta,started=when,elapsed=time.monotonic()-start,sim_time=5,response=resp))
   print(tid,'saved',flush=True)
  obj=read(p);need(obj['request_hash']==digest and obj['items']==meta and obj['id']==tid,'Input mismatch '+tid)
  resp=obj['response']
  a=''.join(c.get('text','') for x in resp.get('output',[])for c in x.get('content',[]) if c.get('type')=='output_text').strip()
  ans=parse(r,a) if resp.get('status')=='completed' and resp.get('model')==config['model'] else None
  row={**r,'response_id':resp.get('id'),'seconds_wall':obj['elapsed'],'valid':int(bool(ans)),'pick':'','start':'','target':j['winner'],'earliest':j['gold'],'hit':'','mae':'','success':'','exact':'','cost_reported':(resp.get('usage') or {}).get('cost')}
  if not ans:blocked.add(chain)
  else:
   k,t=ans;h.append((images,a))
   row.update(pick=k,start=t,hit=int(k==j['winner']),mae=abs(t-j['gold']),success=int([t,k]in j['valid']),exact=int([t,k]==j['valid'][0]))
   pairs.setdefault(r['paired_world'],{})[r['view']]=row
  scores.append(row)
 if mode=='dry':print('Offline input check:',len(seq),'jobs, zero requests');return
 valid=[r for r in scores if r['valid']]
 ids=[r['response_id']for r in valid if r['response_id']]
 need(len(ids)==len(set(ids)),'Duplicate response ID')
 csvwrite(folder/'trials.csv',scores)
 summary=[]
 for fields in [('scene_id','view'),('scene_id','group','view'),('scene_id','view','round')]:
  pool=defaultdict(list)
  for r in valid:pool[tuple(r[x] for x in fields)].append(r)
  for k,a in sorted(pool.items()):summary.append(dict(by='/'.join(fields),key='/'.join(k),n=len(a),**{x:statistics.mean(r[x]for r in a) for x in ['hit','mae','success','exact']}))
 csvwrite(folder/'summary.csv',summary)
 paired=[dict(world=k,**{x:d['full'][x]-d['limited'][x] for x in ['hit','mae','success','exact']})for k,d in pairs.items() if len(d)==2]
 csvwrite(folder/'pairs.csv',paired)
 status=dict(expected=len(seq),responses=len(scores),valid=len(valid),invalid=len(scores)-len(valid),missing=len(seq)-len(scores),pairs=len(paired),complete=len(valid)==len(seq))
 save(folder/'status.json',status);print(status)
 return status
def main():
 ap=argparse.ArgumentParser();ap.add_argument('command',choices=['check','run','audit','export'])
 ap.add_argument('--scenes',default='27,36');ap.add_argument('--id');ap.add_argument('--model',default='gpt-6.2-sol')
 ap.add_argument('--base',choices=['https://home.conc.tech:9999/v1','https://www.dmxapi.cn/v1'],default='https://home.conc.tech:9999/v1')
 ap.add_argument('--limit',type=int,default=0);ap.add_argument('--live',action='store_true');args=ap.parse_args()
 verify()
 need(len(plans)==len({r['trial_id']for r in plans})==3744,'Plan coverage error')
 if args.command=='check':
  process(Path('unused'),dict(ids=args.scenes),'dry');return
 need(args.id and re.fullmatch('[a-zA-Z0-9_-]+',args.id),'Supply --id')
 folder=Path('runs')/args.id;cfg=folder/'config.json'
 if args.command=='run':
  need(args.live and os.environ.get('ATLAS_API_KEY') and args.limit>=0,'Requires --live and host-specific ATLAS_API_KEY')
  select(args.scenes)
  config=dict(ids=args.scenes,base=args.base,model=args.model,version=sha(Path('manifest.json').read_bytes()),run_id=args.id)
  folder.mkdir(parents=True,exist_ok=True)
  if cfg.exists():need(read(cfg)==config,'Run configuration changed')
  else:
   save(cfg,config)
   (folder/'environment.txt').write_text(json.dumps(dict(started=utc(),python=sys.version,platform=platform.system(),machine=platform.machine()),indent=2))
  status=process(folder,config,'live',args.limit)
  if not status['complete'] and not args.limit:raise SystemExit(2)
  return
 config=read(cfg)
 need(config['run_id']==args.id and config['version']==sha(Path('manifest.json').read_bytes()),'Run/version mismatch')
 status=process(folder,config,'audit')
 if args.command=='export':
  target=Path(args.id+'-results.zip')
  with zipfile.ZipFile(target,'w',zipfile.ZIP_DEFLATED) as z:
   for p in sorted(folder.iterdir()):
    if p.suffix in ('.json','.csv','.jsonl','.txt') and not p.is_symlink():z.write(p,p.as_posix())
  print(target,sha(target.read_bytes()))
 if not status['complete']:raise SystemExit(2)
if __name__=='__main__':main()
