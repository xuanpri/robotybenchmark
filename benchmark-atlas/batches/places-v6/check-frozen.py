"""Compare the nine signed-off levels with their archived images and measurements."""
import json
from pathlib import Path

here = Path(__file__).resolve().parent
previous = here.parent / 'places-v5'
levels = '07-L1 07-L2 08-L1 10-L1 10-L2 18-L1 18-L2 20-L1 20-L2'.split()
count = 0
for level in levels:
    old = previous / 'replay' / level
    new = here / 'replay' / level
    assert {f.name for f in old.iterdir()} == {f.name for f in new.iterdir()}, level
    for path in old.iterdir():
        assert path.read_bytes() == (new / path.name).read_bytes(), path
        count += path.suffix == '.jpg'
    name = Path('release', level + '.json')
    assert json.loads((here/name).read_text()) == json.loads((previous/name).read_text()), level
print(f'{len(levels)} frozen levels matched, including {count} JPEG pairs, manual plans and per-tick metrics.')
