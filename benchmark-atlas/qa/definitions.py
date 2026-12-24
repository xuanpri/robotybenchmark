"""Build research-only contracts from the current registry and observed runner behavior."""
from pathlib import Path
from hashlib import sha256
import json
P=Path(__file__).resolve().parent
R=P.parent
load=lambda p:json.loads(p.read_text())
doc=(P/'QA-PIPELINE.md').read_bytes()
version=sha256(doc).hexdigest()
cfg=json.loads(doc.decode().split('```json\n')[-1].split('\n```')[0])
H=cfg['hard'];Q=cfg['review']
inventory=load(R/'collection/inventory.json')
def write(path,obj):
 path.write_text(json.dumps(obj,ensure_ascii=False,indent=1,allow_nan=False)+'\n')
def definitions():
 sites={k:fields for k,*fields in (line.split('\t') for line in (P/'sites.tsv').read_text().splitlines())}
 out={}
 for item in inventory:
  id=item['id'];n=id[:2]
  w=load(P/'worlds'/f'{id}.json')
  assert w['version']==version and [s['seed'] for s in w['worlds']]==cfg['seeds']
  r=w['row'];targets,features,standard,parts=sites[n]
  archive=load(R/'style-review/logic/final'/f'{id}.json')
  count=len(archive['rows'][0]['full'])
  names=targets.split('/')
  if n=='19' and id.endswith('L1'):names=['西闸水位','东闸水位']
  if n=='52' and id.endswith('L1'):standard='目标色带与采样口的相对位置'
  if n=='10' and id.endswith('L1'):standard='入筐顺序与目标包裹'
  if n=='04' and id.endswith('L1'):standard='离火时的目标稠度'
  if n=='15' and id.endswith('L1'):parts='车轮/平交板/收货位'
  if n=='19' and id.endswith('L1'):parts='船体/水面/闸门'
  if n=='52' and id.endswith('L1'):parts='管口/样杯/接收架'
  critical=n in '01 02 03 04 05 16 19 23 26 27 28 37 38 41 42 43 47'.split() or id in ['10-L2','49-L2','52-L2']
  commands=w['commands']
  for a,c in commands.items():
   c['elapsed'].sort();c['timeouts'].sort()
   assert c.get('name'),(id,a)
  engine={'legacy':['embodied-v2/episode.js','src/tasks.js'],'completion':['batches/completion/runner.js','batches/completion/tasks.js'],'sets':['batches/places-v6/runner.js','batches/sets-v4/rules.js'],'stall':['batches/sets-v4/kitchen-kernel.js']}[w['kind']]
  if n=='39':engine.append('batches/sets-v4/shutters.js')
  if n=='52':engine.append('batches/sets-v4/tracer.js')
  worlds=w['worlds']
  specs=dict(id=id,site=n,level=int(id[-1]),title=item['name'],theme=item['theme'],objective=item['goal'],cue=r['遮挡前线索'],hidden=r['隐藏演化'],designAcceptance=r['拟议配对与验收方向'],
    observableEntities=names[:count],groupCount=count,featureFamilies=features.split(','),checkRelations=parts.split('/'),
    referenceToCheck=standard,requiresClarification=critical,referenceAsset=None,
    successRule=item['goal'],failureOutcomes=sorted({x['status'] for s in worlds for x in s['nodes'] if x['status'] not in ['success','running']}),
    actions=commands,observation=dict(resolution=[cfg['width'],cfg['height']],events='初始及已执行命令结束',publicSecondsPerTick=1,reviewHz=cfg['hz'],oracleTicks=[0]+[r[2] for r in worlds[0]['log']]),
    firstChoiceSeconds=[next((t for t,a,end,status,legal in s['log'] if len(legal)>1),None) for s in worlds],
    timeLimit=max(x['t'] for s in worlds for x in s['nodes']),runner=w['kind'],source=engine,branchEvidence=f'worlds/{id}.json')
  out[id]=specs
 assert len(out)==cfg['levels'] and len(sites)*2==len(out)
 write(P/'tasks.json',{'pipeline':version,'config':cfg,'tasks':out})
 return out
if __name__=='__main__':print('Definitions',len(definitions()))
