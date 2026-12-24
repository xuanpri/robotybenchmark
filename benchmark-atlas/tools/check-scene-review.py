"""Check the reusable Atlas scene review evidence layout. Pixel gates use recorded data."""
import argparse
import json
from pathlib import Path

parser = argparse.ArgumentParser(description=__doc__)
parser.add_argument('batch', type=Path)
parser.add_argument('--require-visual-pass', action='store_true', help='Fail if a level needs visual revision')
args = parser.parse_args()
root = args.batch
cards = [line.strip('|').split('|') for line in (root / '场地卡.md').read_text().splitlines()
         if line.startswith('|') and line.strip('|').split('|')[0].isdigit()]
assert cards and all(len(row) == 5 and all(cell.strip() for cell in row) for row in cards), 'Incomplete place card'
ids = [f'{row[0]}-{grade}' for row in cards for grade in ('L1', 'L2')]
assert len(set(ids)) == len(ids)
shortcuts = json.loads((root / 'stages.json').read_text())
assert set(ids) == set(shortcuts), 'Card and timeline rosters differ'
failed = []
for id in ids:
    d = json.loads((root / 'release' / (id + '.json')).read_text())
    folder = root / 'replay' / id
    run = json.loads((folder / 'frames.json').read_text())
    assert d['success'] and run['manual'] and id == run['id'] == d['id'], id
    stages = run['stages']
    hidden = d['onset'] is not None
    middle = 'hidden' if hidden else 'no-onset'
    assert stages['initial'] == 0 and stages['decision'] == d['tick'] - 1 and middle in stages, id
    assert set(shortcuts[id].values()) == {stages[k] for k in ('initial',middle,'decision')}, id
    if hidden:
        assert stages[middle] == d['onset'] and d['boundary'] == 0, id
        assert all(r['limited'] == 0 for r in d['rows'] if d['onset'] <= r['tick'] < d['tick']), id
    for key in stages:
        assert (folder / (key + '.jpg')).stat().st_size > 0, (id,key)
    if not (hidden and all(r['full'] >= 32 and min(r['fullEach']) >= 12 for r in d['rows'])):
        failed.append(id)
print(f'{len(ids)} complete replay records. {len(ids)-len(failed)} met both sampled visual gates.')
print('Needs visual revision:', ', '.join(failed) or 'none')
if args.require_visual_pass and failed:
    raise SystemExit(1)
