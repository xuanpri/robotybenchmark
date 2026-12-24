"""Publish complete, inspected batches into the two offline catalogues."""
from pathlib import Path
import json, shutil, subprocess, sys, tempfile, os
from PIL import Image, ImageDraw
root=Path(__file__).resolve().parent
atlas=root.parents[1]
shelf=atlas/'collection'
batches=['02 03 05 13 15','19 22 23 24 25','26 28 29 33 34','37 38 40 42 43','44 45 47 48 49 51']
def contact(batch):
    sites=batches[batch-1].split()
    phases=['initial','hidden','decision','delivery']
    image=Image.new('RGB',(320*len(phases),len(sites)*2*132),'#f6f4ee')
    pen=ImageDraw.Draw(image)
    for i,site in enumerate(sites):
        for level in (1,2):
            row=(i*2+level-1)*132
            for j,phase in enumerate(phases):
                with Image.open(root/'frames'/f'{site}-L{level}'/f'{phase}.webp') as src:
                    image.paste(src.resize((320,100),Image.Resampling.LANCZOS),(320*j,row+24))
                pen.text((320*j+8,row+5),f'{site}-L{level} / {phase}',fill='#254742')
    image.save(root/'checks'/f'batch-{batch}.jpg',quality=94)
def publish(batch):
    contact(batch)
    published=json.loads((root/'published.json').read_text())
    prior=json.loads((root/'prior-inventory.json').read_text())
    oracles=json.loads((root/'checks/oracles.json').read_text())
    for site in batches[batch-1].split():
        for grade in ('L1','L2'):
            id=f'{site}-{grade}';r=json.loads((root/'checks'/f'{id}.json').read_text())
            assert r['id']==id and r['pass'] and r['boundary']==0 and r['onset'] is not None,id
            assert all(x['limited']==0 for x in r['rows'][r['onset']:r['tick']]),id
            assert sum(o['id']==id and o['outcome']=='success' for o in oracles)==8,id
            assert not any(old['id']==id for old in prior)
            for key in ('initial','history','hidden','decision','delivery','thumb'):
                assert (root/'frames'/id/f'{key}.webp').is_file()
            published[id]={'初始':0,'可见历史':4,'遮挡开始':r['onset'],'关键决定前':r['tick']-1}
    sys.path.insert(0,str(shelf))
    from build import inventory,write_pages
    built=inventory(published)
    assert [i for i in built if i['id'] not in published]==prior
    ids=[site+'-'+level for site in batches[batch-1].split() for level in ('L1','L2')]
    with tempfile.TemporaryDirectory(prefix='atlas-staged-',dir=shelf) as temp:
        dest=Path(temp)
        (dest/'inventory.json').write_text(json.dumps(built,ensure_ascii=False,indent=2))
        (dest/'published.json').write_text(json.dumps(published,ensure_ascii=False,indent=2))
        subprocess.run(['node','candidate.mjs',temp],cwd=root,check=True)
        write_pages(dest,built,published,(dest/'app.bundle').read_text())
        result=subprocess.run(['node','ui-check.mjs',temp,*ids],cwd=root,check=True,text=True,stdout=subprocess.PIPE)
        print(result.stdout.strip())
        (root/'checks'/f'batch-{batch}-ui.log').write_text(result.stdout)
        for id in ids:
            shutil.copyfile(root/'frames'/id/'thumb.webp',shelf/'thumbs'/f'{id}.webp')
        for name in ('app.bundle','inventory.json','gallery.html','gallery-review.html'):
            os.replace(dest/name,shelf/name)
        os.replace(dest/'published.json',root/'published.json')
    print(f'Batch {batch}: {52+len(published)} total levels')
if __name__=='__main__':
    n=int(sys.argv[1]);(contact if '--contact' in sys.argv else publish)(n)
