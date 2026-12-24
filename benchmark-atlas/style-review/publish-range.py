"""Release one inspected site at a time, with its own measurement and UI evidence."""
from pathlib import Path
import json,subprocess,sys,os,tempfile,shutil
root=Path(__file__).resolve().parent
atlas=root.parent
shelf=atlas/'collection'
ext=atlas/'batches/completion'
sys.path.insert(0,str(shelf))
from build import write_pages
def read(p):return json.loads(p.read_text())
def save(p,d):p.write_text(json.dumps(d,ensure_ascii=False,indent=2))
def node(*args,env=None):subprocess.run(['node',*map(str,args)],cwd=root,env=env,check=True)
def publish(site):
    records=read(shelf/'inventory.json')
    folder=root/site
    folder.mkdir(exist_ok=True)
    palette=root/'palette/sites.json'
    old_palette=palette.read_bytes()
    if os.getenv('ATLAS_PALETTE') and site not in read(palette):
        save(palette,read(palette)+[site])
    prior=(root/'sites.json').read_bytes()
    old_stages=(root/'stages.json').read_bytes()
    sites=read(root/'sites.json')
    if site not in sites:sites.append(site)
    save(root/'sites.json',sites)
    try:
        levels=[site+'-L1',site+'-L2'];published=read(ext/'published.json')
        legacy=next(r['legacy'] for r in records if r['id']==levels[0])
        if legacy: node('check-legacy.mjs',site,legacy)
        elif levels[0] in published:
            native=folder/'native'
            node(ext/'inspect.mjs',site,env={**os.environ,'ATLAS_REVIEW_OUTPUT':str(native)})
            for id in levels:
                d=read(native/'checks'/f'{id}.json')
                assert d['pass'] and d['boundary']==0,id
                save(folder/f'{id}.json',d)
                shutil.copyfile(native/'frames'/id/'thumb.webp',folder/f'{id}.webp')
        else: node('inspect.mjs',site)
        if site in {'22','23','24','25','26','29','33','43','44','51'}:
            node('clearance.mjs',site)
            for id in levels:
                gaps=read(folder/f'{id}-clearance.json')
                assert all(v is None or v>=0 for v in [gaps['min'],gaps['cartMin'],gaps['sweptMin']]),id+' equipment clearance'
        stages=read(root/'stages.json')
        if not legacy:
            for id in levels:
                d=read(folder/f'{id}.json')
                stages[id]={'初始':0,'可见历史':4,'遮挡开始':d['onset'],'关键决定前':d['tick']-1}
        save(root/'stages.json',stages)
        with tempfile.TemporaryDirectory(dir=shelf) as tmp:
            stage=Path(tmp)
            save(stage/'inventory.json',records);save(stage/'published.json',published)
            node(ext/'candidate.mjs',stage)
            write_pages(stage,records,published,(stage/'app.bundle').read_text())
            node('review-gallery.mjs',site,stage)
            for file in ['app.bundle','gallery.html','gallery-review.html']:os.replace(stage/file,shelf/file)
        print('Published',site,flush=True)
    except BaseException:
        palette.write_bytes(old_palette)
        (root/'sites.json').write_bytes(prior)
        (root/'stages.json').write_bytes(old_stages)
        raise
for site in sys.argv[1:]:publish(site)
