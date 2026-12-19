import json
from pathlib import Path
import sys


root = Path(sys.argv[1])
folders = {
    'sol62_reference': root.parent / 'scene-123-sol62-eight-2026-12-17',
    'sol62': root / 'sol62-scene4',
    'astra63': root / 'astra63-scenes1-4',
}
views = {'image-overhead': '纯全景', 'image-first-person': '纯第一人称'}
labels = {'escaped': '通关', 'seen': '被发现', 'contact': '接触', 'timeout': '超时',
          'action_budget': '动作上限', 'format_error': '格式错误', 'incomplete': '待续跑'}


def read(path):
    return json.loads(path.read_text())


history, results = {}, {model: {} for model in folders}
for model, folder in folders.items():
    manifest_path = folder / 'manifest.json'
    if not manifest_path.exists():
        continue
    manifest = read(manifest_path)
    for trial in manifest['trials']:
        scene, view, run = key = tuple(trial[name] for name in ('scene', 'view', 'run'))
        base = trial['baseline']
        if key in history and base != history[key]:
            raise ValueError(f'Historical result mismatch for {key}')
        history[key] = base
        run_dir = folder / f'scene-{scene}-{view}-run-{run:03}'
        result_path = run_dir / 'result.json'
        if result_path.exists():
            result = read(result_path)
            if tuple(result[name] for name in ('scene', 'view', 'run')) != key:
                raise ValueError(f'Result does not match {result_path}')
            replay = read(run_dir / 'replay.json')
            attempt, = replay['attempts']
            if (replay['agent'] != manifest['model'] or attempt['seed'] != trial['seed'] or
                    result['outcome'] != attempt['result'] or result['actions'] != len(attempt['decisions']) or
                    abs(result['simulationSeconds'] - attempt['frames'][-1]['full']['time']) > 1e-9):
                raise ValueError(f'Replay does not match {result_path}')
            results[model][key] = result

sol62 = results['sol62_reference'] | results['sol62']
astra63 = results['astra63']


def rate(data, scene, view, count):
    terminal = [data[key]['outcome'] for n in range(1, count + 1)
                if (key := (scene, view, n)) in data and data[key]['outcome'] != 'incomplete']
    cell = f'{terminal.count("escaped")}/{len(terminal)}' if terminal else '—'
    return cell if len(terminal) == count else f'{cell}（完成 {len(terminal)}/{count}）'


def table(title, n_sol, n_astra):
    lines = [f'## {title}', '', '| 场景 | 输入 | GPT‑5.6 Sol | GPT‑6.2 Sol | GPT‑6.3 Astra |', '|---|---|---:|---:|---:|']
    for scene in range(1, 5):
        for view, label in views.items():
            cells = [rate(history, scene, view, n_sol), rate(sol62, scene, view, n_sol), rate(astra63, scene, view, n_astra)]
            lines.append(f'| {scene} | {label} | ' + ' | '.join(cells) + ' |')
    return lines


sol_completed = sum(r['outcome'] != 'incomplete' for r in results['sol62'].values())
astra_completed = sum(r['outcome'] != 'incomplete' for r in astra63.values())
report = [
    '# Scene 1–4 截图对照', '',
    f'新增实验已完成 **{sol_completed + astra_completed}/56 局**。GPT‑6.2 Sol 在 Scene 4 两种视角各 8 局，GPT‑6.3 Astra 在每个场景的两种视角各 5 局。', '',
    '每局独立重置。GPT‑6.3 Astra 按历史第 1–5 局配对。模型输入沿用对应局的截图渲染、动作协议和局内历史。Scene 2–4 沿用历史画面中的 5 m / 90° 红区，实际检测范围由各场景配置决定。', '',
    *table('全部轮次', 8, 5), '', *table('配对的前五轮', 5, 5), '',
    '## 新增逐局结果', '', '| 模型 | 场景 | 输入 | 局次 | 结果 | 动作数 | 模拟时间 |', '|---|---|---|---:|---|---:|---:|',
]
for model, display, scenes, count in [('sol62', 'GPT‑6.2 Sol', [4], 8), ('astra63', 'GPT‑6.3 Astra', range(1, 5), 5)]:
    for scene in scenes:
        for view, label in views.items():
            for run in range(1, count + 1):
                result = results[model].get((scene, view, run))
                if result:
                    link = f'{folders[model].name}/scene-{scene}-{view}-run-{run:03}/result.json'
                    outcome = f'[{labels.get(result["outcome"], result["outcome"])}]({link})'
                    cells = [outcome, str(result['actions']), f'{result["simulationSeconds"]:.2f} 秒']
                else:
                    cells = ['待运行', '—', '—']
                report.append(f'| {display} | {scene} | {label} | {run} | ' + ' | '.join(cells) + ' |')
report += ['', '[GPT‑5.6 Sol 历史结果](../ALL-SCENES-SUMMARY.md) · [Scene 1–3 GPT‑6.2 Sol 历史结果](../scene-123-sol62-eight-2026-12-17/REPORT.md)', '']
temporary = root / 'REPORT.md.tmp'
temporary.write_text('\n'.join(report), encoding='utf-8')
temporary.replace(root / 'REPORT.md')
print(f'New experiments complete: Sol {sol_completed}/16, Astra {astra_completed}/40')
