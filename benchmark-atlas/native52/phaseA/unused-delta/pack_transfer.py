"""Build a standalone prediction-only zipapp without baseline or review files."""
from pathlib import Path
import hashlib,json,os,zipfile,zlib
from concurrent.futures import ThreadPoolExecutor
from compact import filtered,xor
os.chdir(Path(__file__).resolve().parent)
sha=lambda data:hashlib.sha256(data).hexdigest()
manifest=json.loads(Path('jobs.json').read_bytes())
original=manifest['hashes']
assert len(manifest['jobs'])==1872 and len(original)==9360
assert set(original)=={p for j in manifest['jobs'] for p in j['images']}
def blocks(scene):
    bases={};data={};mapping={};known={}
    for p in sorted(x for x in original if x.startswith('frames/'+scene+'/')):
        h=original[p]
        if h in known:
            mapping[p]=known[h]
            continue
        png=Path(p).read_bytes()
        assert sha(png)==h
        raw=filtered(png)
        key=sha(raw)
        mapping[p]=known[h]=key
        if key in data:continue
        # Each count and instant has a reference frame. No reference chains.
        slot=(p.split('/')[2][:2],p.split('/')[-1])
        if slot in bases:
            base,ref=bases[slot]
            blob=xor(raw,ref)
        else:
            bases[slot]=(key,raw)
            base,blob=None,raw
        data[key]=(base,zlib.compress(blob,4))
    return mapping,data

out=Path('../atlas52-run.zip')
manifest['hashes']={}
manifest['deltas']={}
with zipfile.ZipFile(out.with_suffix('.tmp'),'w') as z, ThreadPoolExecutor(8) as pool:
    z.write('__main__.py')
    z.write('compact.py')
    z.write('README-atlas52-run.md')
    for mapping,data in pool.map(blocks,sorted({j['scene'] for j in manifest['jobs']})):
        manifest['hashes'].update(mapping)
        for key,(base,blob) in data.items():
            idx=manifest['deltas']
            if key in idx:continue
            name=f'data/{len(idx)}'
            z.writestr(name,blob)
            idx[key]=(base,name)
    assert set(manifest['hashes'])==set(original)
    z.writestr('jobs.json',json.dumps(manifest,ensure_ascii=False,separators=(',',':')),compress_type=zipfile.ZIP_DEFLATED)
out.with_suffix('.tmp').replace(out)
print(out,out.stat().st_size,len(manifest['deltas']))
out.with_suffix('.zip.sha256').write_text(sha(out.read_bytes())+'  '+out.name+'\n')
