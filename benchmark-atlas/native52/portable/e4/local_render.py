"""Prepare a private renderer and a resumable frame cache beside the transferred zip."""
import hashlib,json,shutil,subprocess,sys
from pathlib import Path

class LocalFrames:
    def __init__(self,root):
        self.root=root
    def read(self,p):
        return (self.root/p).read_bytes()

def prepare(z,path,d,jobs):
    cache=path.parent/('.atlas52-'+hashlib.sha256(z.read('scene.js')+z.read('jobs.json')+z.read('render.cjs')).hexdigest()[:16])
    cache.mkdir(exist_ok=True)
    frames=LocalFrames(cache)
    required={p for j in jobs for path0 in j["images"] for p in (path0,path0.replace('/full/','/limited/'))}
    def failures():
        return [p for p in sorted(required) if not (cache/p).is_file() or hashlib.sha256(frames.read(p)).hexdigest()!=d['hashes'][p]]
    missing=sorted({p.split('/')[1] for p in failures()})
    if missing:
        node=shutil.which('node')
        if not node or int(subprocess.check_output([node,'-p','process.versions.node.split(".")[0]']))<20:
            sys.exit('需要安装 Node.js 20 或更高版本，安装后重复原命令。')
        for name in z.namelist():
            if name.startswith(('worlds/','playwright-core/')) or name in ('scene.js','render.cjs'):
                z.extract(name,cache)
        print(f'待渲染 {len(missing)} 场。缓存目录 {cache}。完成校验前不调用模型。',flush=True)
        subprocess.run([node,'render.cjs',*missing],cwd=cache,check=True)
        bad=failures()
        if bad:
            (cache/'mismatch.json').write_text(json.dumps(bad))
            sys.exit(f'有 {len(bad)} 帧与验收版字节不一致，未调用 API。请检查操作系统、字体和浏览器版本，见 {cache}/mismatch.json。')
    print(f'已校验 {len(required)} 张本机渲染的双视角图片。')
    return frames
