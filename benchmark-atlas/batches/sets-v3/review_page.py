"""Embed archived screenshots in the standalone annotated review."""
import base64
import hashlib
import io
import json
import re
from PIL import Image


def write_review(root, order, names, descriptions):
    images, captures = {}, {}
    for directory in ('before', 'after', 'before-blind', 'after-blind'):
        folder = root/'review'/directory
        captures[directory] = {}
        for row in json.loads((folder/'index.json').read_text()):
            task = row['key']
            frames = {}
            for role, stamp in [('full', 0), ('history', row['history']), ('decision', row['decision'])]:
                path = folder/f'{task}-{role}.png'
                fingerprint = hashlib.sha256(path.read_bytes()).hexdigest()
                if fingerprint not in images:
                    with Image.open(path) as image:
                        stream = io.BytesIO()
                        image.save(stream, format='WEBP', lossless=True, method=3, exact=True)
                    images[fingerprint] = 'data:image/webp;base64,' + base64.b64encode(stream.getvalue()).decode()
                frames[role] = dict(image=fingerprint, seconds=float(re.search(r'[0-9.]+', str(stamp))[0]),
                                    source=str(path.relative_to(root)))
            captures[directory][task] = frames
        assert set(captures[directory]) == set(order)
    data = dict(tasks=[dict(id=k, name=names[k], description=' '.join(descriptions.get(k, [])[:2])) for k in order],
                frames=captures, images=images)
    template = (root/'review-template.html').read_text()
    payload = json.dumps(data, ensure_ascii=False, separators=(',', ':')).replace('<', r'\u003c')
    (root/'review-images.html').write_text(template.replace('<!-- REVIEW_DATA -->', payload))
