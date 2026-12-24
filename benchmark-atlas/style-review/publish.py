from pathlib import Path
import os,sys,tempfile,subprocess,json
here=Path(__file__).resolve().parent
catalogue=here.parent/'collection'
sys.path.insert(0,str(catalogue))
from build import write_pages
site=sys.argv[1]
def node(*args):
    subprocess.run(['node',*map(str,args)],check=True,cwd=here)
node('inspect.mjs',site)
with tempfile.TemporaryDirectory(dir=catalogue) as temp:
    stage=Path(temp)
    for name,source in [('inventory.json',catalogue),('published.json',here.parent/'batches/completion')]:
        (stage/name).write_bytes((source/name).read_bytes())
    node('../batches/completion/candidate.mjs',stage)
    write_pages(stage,json.loads((stage/'inventory.json').read_text()),json.loads((stage/'published.json').read_text()),(stage/'app.bundle').read_text())
    node('review-gallery.mjs',site,stage)
    for name in ['app.bundle','gallery.html','gallery-review.html']:
        os.replace(stage/name,catalogue/name)
