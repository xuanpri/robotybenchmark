from pathlib import Path
import hashlib,json,os,zipfile
os.chdir(Path(__file__).resolve().parent)
manifest=json.loads(Path('jobs.json').read_bytes())
report=json.loads(Path('evidence/audit.json').read_bytes())
phase=json.loads(Path('phaseA/measurements.json').read_bytes())
assert len(phase)==52 and all(len(m['after'])==36 for m in phase.values())
for m in phase.values():
    for trial in m['after']:
        assert not trial['marks']
        assert trial['sha']==[manifest['hashes']['frames/'+trial['id'].replace('-','/')+'/'+str(j)+'.png'] for j in range(5)]
assert len(manifest['jobs'])==1872 and len(manifest['hashes'])==9360 and not report['errors']
out=Path('../atlas52-full.zip')
# Put the Python entry point first and keep the zip below 4 GiB for pre-3.13 zipimport.
# Standard ZIP uses unsigned 32-bit offsets. Python otherwise requests ZIP64 at 2 GiB.
zipfile.ZIP64_LIMIT=0xffffffff
with zipfile.ZipFile(out.with_suffix('.tmp'),'w',allowZip64=False) as z:
    for name in ['__main__.py','jobs.json','README-atlas52-full.md','engine.py','collision.py','prompts.py','validate.py','gallery.py','session.js','variables.js','full-camera.js','full-camera.json','render.mjs','pilots.py','bundle.mjs','scan.mjs','verify-base.mjs','browser.mjs','motion.py','原版保留规范.md','validation.log','evidence/audit.json','evidence/scenes.csv','evidence/observations.csv','evidence/contrasts.csv','evidence/browser.log','evidence/mock.log','selftest.py']:
        z.write(name,name,compress_type=zipfile.ZIP_DEFLATED)
    for p in ['phaseA/scenes.csv','phaseA/trials.csv','phaseA/measurements.json','phaseA/release.json','phaseA/验收说明.md','phaseA/probe.js','phaseA/run.mjs','phaseA/verify.mjs','phaseA/v22-rebuild.log','phaseA/recheck.log','phaseA/web.log','phaseA/changes.json','phaseA/check.py','phaseA/score.py']:
        z.write(p,compress_type=zipfile.ZIP_DEFLATED)
    for p in sorted(Path('baseline').glob('*/*')):z.write(p)
    for p in sorted(Path('evidence').glob('*')):
        if p.as_posix() not in z.namelist() and (p.suffix=='.json' or p.name in ('original.sha256','base.log','motion.log')):z.write(p,compress_type=zipfile.ZIP_DEFLATED)
    for p in sorted(Path('worlds').glob('*.json')):z.write(p,compress_type=zipfile.ZIP_DEFLATED)
    for name in ['variables52.json','variables52.csv','protocol.md',*[f'frozen/{i}/{filename}' for i in [27,36] for filename in ['design.json','prompt.txt']]]:
        if name=='protocol.md':
            z.writestr('design52/'+name,Path('../design52/'+name).read_text().replace('../native52/原版保留规范.md','../原版保留规范.md'))
        else:z.write('../design52/'+name,'design52/'+name,compress_type=zipfile.ZIP_DEFLATED)
    for name in ['gallery-52.html','gallery-52-review.html']:
        b=Path('../'+name).read_text().replace('native52/frames/','frames/').replace('native52/baseline/','baseline/')
        b=b.replace('native52/phaseA/review.html#','phaseA/scenes.csv#').replace('查看逐题报告','查看验收表')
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
