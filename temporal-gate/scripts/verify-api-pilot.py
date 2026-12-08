"""Check exact benchmark payloads and the matched observation policy."""
import base64
from functools import lru_cache
import hashlib
import json
from pathlib import Path
import re
import sys

root = Path(sys.argv[1])
experiment = json.loads((root / 'experiment.json').read_text())
world_c = experiment.get('world') == 'world-c'
middle_world = experiment.get('world') in ('world-m1', 'world-m2')
v2 = experiment.get('protocolVersion') in tuple(f'world-{w}-partial-observation-v2' for w in ('a', 'b', 'c', 'm1', 'm2'))
continuous_sample_ms = experiment.get('continuousSampleIntervalMs')
unshielded = experiment.get('panoramaVisibility') == 'always-visible'
planned = {trial['id']: trial['condition'] for trial in experiment['trialPlan']}
replication_arm = experiment.get('replicationArm')
if replication_arm:
    assert replication_arm in ('first-person', 'unshielded-panorama')
    assert unshielded == (replication_arm == 'unshielded-panorama')
    assert set(planned.values()) == ({'P-Unknown'} if unshielded else {'E-Unknown'})
    assert len(planned) == len(experiment['phaseOffsetsMs'])
else:
    assert len(planned) == (3 if unshielded else 9 if world_c else 18 if v2 else 15)
if unshielded:
    assert v2 and set(planned.values()) == {'P-Unknown'}
    if not replication_arm:
        baseline = json.loads((Path(experiment['pairedBaseline']) / 'experiment.json').read_text())
        assert baseline['phaseOffsetsMs'] == experiment['phaseOffsetsMs']
    if world_c or middle_world:
        assert continuous_sample_ms == 500
        assert 'at all times' in experiment['prompt']
    elif not replication_arm:
        assert experiment['prompt'] == baseline['prompt'].replace('Gate evidence is available only while it is clear.',
            'The fixed overview shows gate D even when the observation window is opaque.')
if v2:
    assert experiment['transparentSampleIntervalMs'] == (500 if middle_world else 250)
else:
    assert experiment['framesPerSecond'] == 10
prompt = experiment['prompt']
frame_label = re.compile(r'\[t = (\d+)\.(\d{3})s\]' if v2 else r'Screenshot simulation time: (\d+)\.(\d{3}) seconds\.')

if v2:
    offsets = experiment['phaseOffsetsMs']
    if not replication_arm:
        assert len(set(offsets)) == 3
    assert all(trial['phaseOffsetMs'] == offsets[int(trial['id'].rsplit('-', 1)[1]) - 1]
               for trial in experiment['trialPlan'])
    window = experiment['observationWindow']

    def clear(t):
        return (t + window['phaseOffsetMs']) % window['periodMs'] < window['transparentMs']


def v2_times(through_ms):
    if unshielded and continuous_sample_ms is not None:
        return list(range(0, through_ms + 1, continuous_sample_ms))
    times = [0]
    for t in range(1, through_ms + 1):
        if clear(t):
            if not clear(t - 1) or t % experiment['transparentSampleIntervalMs'] == 0:
                times.append(t)
        elif clear(t - 1) or clear(t + 1):
            times.append(t)
    return times


@lru_cache
def png(path):
    file = root / path
    raw = file.read_bytes()
    assert file.stem == hashlib.sha256(raw).hexdigest()
    assert raw[:8] == b'\x89PNG\r\n\x1a\n'
    assert int.from_bytes(raw[16:20], 'big') == 960
    assert int.from_bytes(raw[20:24], 'big') == 540
    return 'data:image/png;base64,' + base64.b64encode(raw).decode('ascii')


def stamp(match):
    return int(match[1]) * 1000 + int(match[2])


def validate(receipt, condition):
    request = receipt['request']
    assert request['model'] == experiment['model']
    assert request['instructions'] == prompt
    assert request['stream'] is True and request['store'] is False
    assert 'previous_response_id' not in request

    prior_actions = [json.loads(message['content']) for message in request['input']
                     if message['role'] == 'assistant']
    assert all(action['type'] == 'WAIT' for action in prior_actions)
    assert sum(action['durationMs'] for action in prior_actions) == receipt['simTimeMs']
    if v2:
        assert receipt['decisionTurn'] == len(prior_actions) + 1 <= experiment['maxTurns']
        assert all(experiment['minWaitMs'] <= action['durationMs'] <= experiment['maxWaitMs'] and
                   action['durationMs'] % experiment['waitStepMs'] == 0 for action in prior_actions)

    image_times, text_times, local_text = [], [], []
    for item in request['input']:
        content = item['content']
        if isinstance(content, str):
            assert content.isascii()
            local_text.append(content)
            if v2:
                for line in content.splitlines():
                    match = frame_label.match(line)
                    if match:
                        time = stamp(match)
                        text_times.append(time)
                        assert ('gate not visible' in line) == (not clear(time))
            continue
        for index, part in enumerate(content):
            if part['type'] == 'input_text':
                assert part['text'].isascii()
                local_text.append(part['text'])
            else:
                assert part['type'] == 'input_image' and index > 0
                match = frame_label.fullmatch(content[index - 1]['text'])
                assert match
                image_times.append(stamp(match))
                part['image_url'] = png(part['image_url'])

    known = condition.endswith('-Known') if v2 else condition in ('A', 'AB', 'AC')
    assert ('actual motion schedule' in '\n'.join(local_text)) == known
    if v2:
        samples = v2_times(receipt['simTimeMs'])
        assert len(samples) <= experiment['imageLimit']
        assert (image_times, text_times) == (([], samples) if condition.startswith('T-') else (samples, []))
    else:
        assert image_times == ([] if condition == 'A' else list(range(0, receipt['simTimeMs'] + 1, 100)))
    payload = json.dumps(request, separators=(',', ':'), ensure_ascii=False).encode()
    assert hashlib.sha256(payload).hexdigest() == receipt['payloadSHA256']


receipts = 0
for name, condition in planned.items():
    for file in sorted((root / name / 'wire').glob('*.json')):
        validate(json.loads(file.read_text()), condition)
        receipts += 1

print(f'Checked {receipts} exact English request payloads, frame hashes and the simulation clock.')
