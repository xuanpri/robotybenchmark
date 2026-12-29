from pathlib import Path
from zipfile import ZipFile,ZIP_DEFLATED
import os,hashlib,subprocess
os.chdir(Path(__file__).resolve().parents[1])
subprocess.run(['node','portable/build.mjs'],check=True)
root=Path('../../temporal-gate/node_modules')
dest=Path('../atlas52-local.zip')
s=Path('__main__.py').read_text()
s=s[:s.index("        for p,v in d['hashes']")]+s[s.index('        chosen='):]
s=s.replace('        if args.rescore:\n','''        if args.rescore:
            with zipfile.ZipFile(args.rescore) as results:
                saved=json.loads(results.read('config.json'))
                if saved['version']!=sha(raw):sys.exit('回传包不匹配')
                jobs=[j for j in d['jobs'] if j['scene'] in saved['scope']]
        from local_render import prepare
        z=prepare(z,path,d,jobs)
        if args.rescore:
''').replace(' · 已校验 {len(d["hashes"])} 张图片','')
with ZipFile(dest.with_suffix('.tmp'),'w',ZIP_DEFLATED,compresslevel=6) as arc:
    arc.writestr('__main__.py',s)
    for p in ['local_render.py','render.cjs','scene.js','README-atlas52-local.md']:arc.write('portable/'+p,p)
    arc.write('jobs.json');arc.write('phaseA/release.json','release.json')
    for w in sorted(Path('worlds').glob('??.json')):arc.write(w)
    for f in sorted((root/'playwright-core').rglob('*')):
        if not f.is_file():continue
        rel=f.relative_to(root).as_posix()
        if '/lib/vite/' in rel or '/types/' in rel or f.suffix in ['.ts','.md','.png']:continue
        arc.write(f,rel)
    arc.write(root/'three/LICENSE','three-LICENSE.txt')
with ZipFile(dest.with_suffix('.tmp')) as z:
    assert not any(p.lower().endswith(('.png','.jpg','.jpeg','.gif','.webp','.mp4','.webm','.zip','.bin')) for p in z.namelist())
    assert not z.testzip()
    print(len(z.namelist()),'files')
dest.with_suffix('.tmp').replace(dest)
dest.with_suffix('.zip.sha256').write_text(hashlib.sha256(dest.read_bytes()).hexdigest()+'  '+dest.name+'\n')
print(dest,dest.stat().st_size)
