from score import *
import shutil
P=Path('phaseA')
def read(path):return json.loads(path.read_bytes())
def save(path,obj):path.write_text(json.dumps(obj,ensure_ascii=False,indent=1))
def csvout(path,rows):
 with path.open('w',encoding='utf-8-sig',newline='') as f:
  w=csv.DictWriter(f,fieldnames=rows[0]);w.writeheader();w.writerows(rows)
def ranked(s):
 options=[]
 for stage in ['before','after','camera','fine','detail','last']:
  rows=load(stage,s)
  if rows is None or not valid(stage,s):continue
  q=summaries(rows)
  score=(q['block'],q['alerts']+q['occluded']+q['weak']-q['clear'], -min(q['minimum'],256),stage!='before')
  options.append((score,stage,rows,q))
 return options
def selection():
 override=read(P/'selection.json') if (P/'selection.json').exists() else {}
 out={}
 for s in range(1,53):
  options=ranked(s);choice=min(options,key=lambda x:x[0])
  if str(s) in override:choice=next(x for x in options if x[1]==override[str(s)])
  out[s]=(options[0],choice)
  print(f'{s:02}',names[s-1],choice[1],*[choice[3][k] for k in ('block','occluded','weak','small','clear','minimum','ratio')])
 return out
def source(s,stage):
 if stage=='camera':return 'after' if s in read(P/'choices.json') else 'before'
 return stage
def merge(out):
 # Consolidate the tested edits by original source line. The only multi-line expansion is the feeder.
 sites={58:1,62:1,79:3,91:4,104:11,108:6,110:11,114:15,123:16,124:16,128:16,137:21,139:21,152:27,206:20,216:20,233:7,234:12,242:8,246:9,254:10,261:14,270:18,281:30,291:32,299:35,328:46,342:52,392:25,395:47,405:47,407:42,408:33}
 files={k:Path(v+'.js').read_text().splitlines(True) for k,v in dict(before='unmodified',after='candidate',fine='refined',detail='detail',last='last').items()}
 base=files['before'];merged=[]
 for l,line in enumerate(base,1):
  if 416<=l<=437 and 'case ' in line:sites[l]=int(line.split('case ')[1].split(':')[0])
  if l not in sites:
   assert all(line==f[l-1+4*(l>430 and k!='before')] for k,f in files.items()),l
   merged.append(line);continue
  s=sites[l];k=source(s,out[s][1][1]);f=files[k]
  idx=l-1+4*(l>430 and k!='before')
  merged.extend(f[idx:idx+1+4*(l==430 and k!='before')])
 Path('variables.js').write_text(''.join(merged))
def publish(out):
 design=read(Path('../design52/variables52.json'))
 views={};table=[];checks=[];evidence={};stages={}
 oldjobs=read(P/'backup/jobs.json');risk=set(read(P/'backup/evidence/audit.json')['review'])
 for s,(original,choice) in out.items():
  sid=f'{s:02}';stage=choice[1];stages[sid]=stage
  assert choice[3]['block']==0,(sid,stage)
  if stage in ('camera','fine','detail','last'):
   cam=read(P/({'camera':'views','fine':'refined','detail':'detail','last':'last'}[stage]+'.json'))[str(s)]
   if cam:views[str(s)]=cam
  before=original[2];rows=choice[2];assert len(rows)==36
  for a,b in zip(before,rows):
   assert a['id']==b['id']
   _,g,i=a['id'].split('-')
   for j in range(5):
    rel=Path('frames',sid,g,i,str(j)+'.png')
    assert oldjobs['hashes'][str(rel)]==a['sha'][j]
    src=P/stage/rel
    assert hashlib.sha256(src.read_bytes()).hexdigest()==b['sha'][j]
    if not rel.exists() or hashlib.sha256(rel.read_bytes()).hexdigest()!=b['sha'][j]:
     shutil.copyfile(src,rel.with_suffix('.new'));rel.with_suffix('.new').replace(rel)
   checks.append(dict(id=a['id'],stage=stage,old_small=int(a['id'] in risk),before='、'.join(a['marks']),after='、'.join(b['marks']),minimum=min(min(v['area']) for v in b['objects']),ratio=min(min(v['ratio']) for v in b['objects'])))
  evidence[sid]=dict(before=before,after=rows)
  raw=P/stage/(sid+'.probe') if stage!='before' else P/'backup/evidence'/(sid+'.json')
  shutil.copyfile(raw,Path('evidence',sid+'.json'))
  table.append(dict(scene=sid,name=design[s-1]['场景'],feature=names[s-1],stage=stage,full_changed=int(str(s) in views),local_variant=source(s,stage),old_small=sum(r['id'] in risk for r in rows),**{'before_'+k:v for k,v in original[3].items()},**choice[3]))
 merge(out)
 save(Path('full-camera.json'),views);save(P/'release.json',stages)
 csvout(P/'scenes.csv',table);csvout(P/'trials.csv',checks)
 (P/'measurements.json').write_text(json.dumps(evidence,ensure_ascii=False,separators=(',',':')))
 for stage in ('before','after'):
  print(stage,'no alerts',sum(not r[stage] for r in checks),'previously flagged now clear',sum(not r[stage] and r['old_small'] for r in checks))
 print('changed',sum(x!='before' for x in stages.values()),'cameras',len(views))
if __name__=='__main__':
 out=selection()
 if '--publish' in sys.argv:publish(out)
