from audit import *
import random
def schedule(js):
 # Same draw order across all four cells, views and formats. Never consult a prediction.
 rng=random.Random(260052)
 for _ in range(10000):
  ids=rng.sample(range(9),9)
  if all(any(not common([g[ids[i]] for i in m]) for m in subsets) for g in js for subsets in ([[a,a+1,a+2] for a in [0,3,6]],[[a,a+3,a+6] for a in range(3)])):
   return ids
 print('chain hidden, round only',js[0][0]['scene'])
 for _ in range(10000):
  ids=rng.sample(range(9),9)
  if all(any(not common([g[ids[i]] for i in range(a,a+3)]) for a in [0,3,6]) for g in js):return ids
 raise ValueError('round')
def run():
 source=read('jobs.json');out=[];seq={}
 for s in range(1,53):
  sid=f'{s:02}';groups=defaultdict(list)
  for x in source['jobs']:
   if x['scene']==sid:groups[x['group']].append(x)
  ids=schedule(list(groups.values()));seq[sid]=ids
  for g,items in groups.items():
   for k,i in enumerate(ids):
    j=items[i];assert j['world']==i
    out.append(dict(j,round=k//3+1,chain=k%3+1))
 save(D/'order.json',seq);save(D/'full-schedule.json',dict(source,jobs=out))
 print(len(out),'same draws, balanced by both row and column')
class Reader:
 def read(self,p):return Path(p).read_bytes()
def payloads():
 build=runpy.run_path('__main__.py')['payload']
 source=read(D/'full-schedule.json');res=[]
 for fmt in ['chat/completions','responses']:
  hist=defaultdict(list)
  for j in source['jobs']:
   h=hist[j['scene'],j['group'],j['chain']]
   assert len(h)+1==j['round']
   b=build(Reader(),j,h,{'url':'offline/'+fmt,'model':'offline'})
   data=json.loads(b);items=data['input' if fmt=='responses' else 'messages'][0]['content']
   text=[x['text'] for x in items if 'text' in x]
   assert text==[j['prompt'][0]]+[v for _,a in h for v in ('往题。','当时你的预测为 '+a+'。')]+['当前新题。',j['prompt'][1]]
   urls=[x['image_url'] for x in items if 'image_url' in x]
   assert [sha(base64.b64decode((x if isinstance(x,str) else x['url']).split(',')[1])) for x in urls]==[source['hashes'][f] for paths,_ in h+[(j['images'],'')] for f in paths]
   res.append(dict(id=j['id'],format=fmt,round=j['round'],chain=j['chain'],images=len(urls),digest=sha(b)))
   h.append((j['images'],'1 '+str(j['high'])))
 table(D/'payloads.csv',res);print(len(res),'offline payloads')
if __name__=='__main__':run();payloads()
