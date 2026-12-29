from pathlib import Path
import hashlib,json,os,zipfile
os.chdir(Path(__file__).resolve().parent)
manifest=json.loads(Path('jobs.json').read_bytes())
report=json.loads(Path('evidence/audit.json').read_bytes())
assert len(manifest['jobs'])==1872 and len(manifest['hashes'])==9360 and not report['errors']
out=Path('../atlas52-full.zip')
# Put the Python entry point first and keep the zip below 4 GiB for pre-3.13 zipimport.
# Standard ZIP uses unsigned 32-bit offsets. Python otherwise requests ZIP64 at 2 GiB.
zipfile.ZIP64_LIMIT=0xffffffff
with zipfile.ZipFile(out.with_suffix('.tmp'),'w',allowZip64=False) as z:
    for name in ['__main__.py','jobs.json','README-atlas52-full.md','engine.py','collision.py','prompts.py','validate.py','gallery.py','scene.js','render.js','render.mjs','spaces.tsv','场所.md','validation.log','evidence/audit.json','evidence/scenes.csv','evidence/observations.csv','evidence/contrasts.csv','evidence/browser.log','evidence/mock.log','selftest.py']:
        z.write(name,name,compress_type=zipfile.ZIP_DEFLATED)
    for p in sorted(Path('worlds').glob('*.json')):z.write(p,compress_type=zipfile.ZIP_DEFLATED)
    for name in ['variables52.json','variables52.csv','protocol.md',*[f'frozen/{i}/{filename}' for i in [27,36] for filename in ['design.json','prompt.txt','preflight.log']]]:
        z.write('../design52/'+name,'design52/'+name,compress_type=zipfile.ZIP_DEFLATED)
    for name in ['gallery-52.html','gallery-52-review.html']:
        b=Path('../'+name).read_text().replace('experiment52/frames/','frames/')
        z.writestr(name,b,compress_type=zipfile.ZIP_DEFLATED)
    for path,expected in manifest['hashes'].items():
        data=Path(('../' if path.startswith('design52/') else '')+path).read_bytes()
        assert hashlib.sha256(data).hexdigest()==expected
        z.writestr(path,data)
out.with_suffix('.tmp').replace(out)
digest=hashlib.sha256()
with out.open('rb') as f:
    while b:=f.read(8*1024**2):digest.update(b)
out.with_suffix('.zip.sha256').write_text(digest.hexdigest()+'  '+out.name+'\n')
print(out,out.stat().st_size,digest.hexdigest())
