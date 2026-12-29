set -eu
cd ..
sha256sum -c atlas52-transfer.zip.sha256
sha256sum -c atlas52-design.zip.sha256
dest=$(mktemp -d)
echo "$dest"
python3 -m zipfile -e atlas52-transfer.zip "$dest"
cd "$dest/design52"
python3 run.py check
if python3 run.py check --scenes all; then exit 1; fi
python3 selftest.py > fixture.log
tail -1 fixture.log
python3 - <<'PY' > dry.log
import run
from pathlib import Path
d=Path('runs/test');d.mkdir(parents=True)
cfg=dict(run_id='test',base='offline',model='offline',version=run.sha(Path('manifest.json').read_bytes()),ids='27,36')
run.save(d/'config.json',cfg)
run.ask=lambda *x:dict(model='offline',status='completed',id=str(len(list(d.glob('*.json')))),output=[dict(content=[dict(type='output_text',text='1 7')])])
run.os.environ['ATLAS_API_KEY']='fixture'
run.process(d,cfg,'live')
PY
python3 run.py export --id test
mv runs saved-fixture
python3 receive.py test-results.zip "$(sha256sum test-results.zip|cut -d ' ' -f1)"
cmp saved-fixture/test/summary.csv runs/test/summary.csv
cmp saved-fixture/test/trials.csv runs/test/trials.csv
cmp saved-fixture/test/pairs.csv runs/test/pairs.csv
echo 'PASS round trip'
