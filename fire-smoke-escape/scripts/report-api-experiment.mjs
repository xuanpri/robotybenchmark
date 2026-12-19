import assert from 'node:assert/strict'
import { createHash } from 'node:crypto'
import { readFile, writeFile } from 'node:fs/promises'
import { relative, resolve } from 'node:path'

const [directory, original] = process.argv.slice(2)
assert(directory, 'Usage: node scripts/report-api-experiment.mjs <experiment output directory> [original experiment directory]')
const load = async (name, dir = directory) => {
  try { return JSON.parse(await readFile(resolve(dir, name), 'utf8')) }
  catch (error) { if (error.code === 'ENOENT') return null; throw error }
}
const experiment = await load('experiment.json')
assert(experiment && !experiment.offline, 'Expected a live experiment manifest')
const records = await Promise.all(experiment.trials.map(async trial => ({
  ...trial, ...await load(trial.id + '.json'),
})))
const labels = {
  'text-only': 'Text', 'image-first-person': '第一人称', 'image-overhead': '全景',
  'text-first-person': 'Text + 第一人称', 'text-overhead': 'Text + 全景',
}
const conditionIds = [...new Set(experiment.trials.map(trial => trial.condition))]
const ended = new Set(['escaped', 'burned', 'smoke_over_limit', 'trapped_all_exits_blocked', 'timeout', 'invalid_action'])
const attempts = records.flatMap(record => (record.turns ?? []).flatMap(turn => turn.attempts))
const responses = attempts.filter(attempt => attempt.response)
const successful = records.filter(record => record.outcome === 'escaped')
const complete = records.filter(record => ended.has(record.outcome))
const paired = experiment.ignitionOrder || experiment.hazardOrder
const caseLabel = experiment.case ? ` · Case ${experiment.case}` : ''
const modelLabel = ({
  'gpt-6.2-sol': 'GPT‑6.2 Sol',
  'gpt-6.3-astra': 'GPT‑6.3 Astra',
})[experiment.model] ?? experiment.model
const fire5Design = experiment.case
  ? `两组各局均为 Case ${experiment.case}。第 7 步打开 ${experiment.case === 1 ? 'A 侧 D1' : 'B 侧 D2'}，第一人称疏散牌指向出口 ${experiment.case === 1 ? 'B' : 'A'}。最短逃生需要 10 步。单案例结果无法检验模型是否会随安全出口变化而改变选路。`
  : experiment.hazardOrder ? `两组按相同顺序配对，第 7 步打开防火门的一侧依次为 ${paired.join('、')}。两个案例的全景首帧完全相同，第一人称首帧的疏散牌指向各自的安全出口。两侧最短逃生均为 10 步。` : undefined
const failures = new Map()
for (const { error } of attempts) {
  if (error) failures.set(error, (failures.get(error) ?? 0) + 1)
}

const lines = [
  experiment.scenarioId ? `# ${experiment.scenarioId.replace(/^fire/, 'Fire')}${caseLabel} · ${modelLabel} 纯截图实验`
    : original ? `# Fire1 · ${modelLabel} 纯视觉追加实验` : `# Fire1 · ${modelLabel} 五组实验`,
  '',
  `模型 \`${experiment.model}\`，网关 \`${experiment.base}\`，地图 **${experiment.layout}**。各局独立、同一起点，推理期间停表。每局最多 ${experiment.maxActions} 步。`,
  ...(fire5Design ? ['', fire5Design]
    : experiment.ignitionOrder ? ['', `两组按相同顺序配对，起火侧依次为 ${paired.join('、')}。两种起火布局的首帧第一人称截图完全相同，全景截图显示各自的烟雾分布。两条无火支路在各自布局中的最短逃生用步均为 8。`] : []),
  '',
  `已完成 **${complete.length}/${records.length}** 局，成功逃生 **${successful.length}** 局。接口请求 **${attempts.length}** 次，收到有效模型响应 **${responses.length}** 次。`,
  '',
  '| 设定 | 成功 / 完成 | 起火格 | 烟雾超限 | 路线全断 | 超时 | 动作格式错误 | 接口中断 | 未完 / 未启动 | 成功步数 |',
  '| --- | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | --- |',
]
for (const condition of conditionIds) {
  const group = records.filter(record => record.condition === condition)
  const count = outcome => group.filter(record => record.outcome === outcome).length
  const finished = group.filter(record => ended.has(record.outcome)).length
  const incomplete = count('incomplete')
  const steps = group.filter(record => record.outcome === 'escaped').map(record => record.end.step)
  lines.push(`| ${labels[condition]} | ${finished ? `${count('escaped')}/${finished}` : '—'} | ${count('burned')} | ${count('smoke_over_limit')} | ${count('trapped_all_exits_blocked')} | ${count('timeout')} | ${count('invalid_action')} | ${incomplete} | ${group.length - finished - incomplete} | ${steps.join(', ') || '—'} |`)
}
if (paired) {
  lines.push('', '## 首次进入支路', '', '以角色第一次从路口进入的支路计分。安全支路指通往该案例可行出口的支路。', '',
    '| 设定 | 首次进入安全支路 | 首次进入危险支路 | 已完成但未进入支路 |',
    '| --- | ---: | ---: | ---: |')
  for (const condition of conditionIds) {
    const group = complete.filter(record => record.condition === condition)
    const safe = group.filter(record => record.firstBranch?.safe).length
    const unsafe = group.filter(record => record.firstBranch?.safe === false).length
    lines.push(`| ${labels[condition]} | ${group.length ? `${safe}/${group.length}` : '—'} | ${unsafe} | ${group.length - safe - unsafe} |`)
  }
}
if (original) {
  const baselineBytes = await readFile(resolve(original, 'experiment.json'))
  const baseline = JSON.parse(baselineBytes)
  assert(baseline && !baseline.offline, 'Expected an original live experiment manifest')
  for (const key of ['model', 'base', 'layout', 'scenarioId', 'case', 'approvalSha256', 'maxActions']) {
    assert.equal(experiment[key], baseline[key], `Incompatible original experiment: ${key}`)
  }
  const prior = await Promise.all(baseline.trials.filter(trial => conditionIds.includes(trial.condition))
    .map(trial => load(trial.id + '.json', original)))
  assert(prior.every(record => record && ended.has(record.outcome)))
  const baselineCheck = await load('baseline-verification.json')
  const baselineTurns = prior.reduce((total, record) => total + record.turns.length, 0)
  if (baselineCheck) {
    assert.equal(baselineCheck.manifestSha256, createHash('sha256').update(baselineBytes).digest('hex'))
    assert.equal(baselineCheck.frames, baselineTurns)
    assert(Array.isArray(baselineCheck.mismatches))
  }
  const comparable = baselineCheck ? baselineCheck.mismatches.length === 0 : experiment.captureSha256 === baseline.captureSha256
  const score = (group, predicate) => {
    const finished = group.filter(record => ended.has(record.outcome))
    return finished.length ? `${finished.filter(predicate).length}/${finished.length}` : '—'
  }
  if (baselineCheck) {
    const matches = baselineCheck.frames - baselineCheck.mismatches.length
    lines.push('', `重渲染核对原实验的截图，${matches}/${baselineCheck.frames} 张与原实验逐字节一致。[核对记录](./baseline-verification.json)`)
  }
  lines.push('', comparable ? '## 与原实验合并' : '## 与原实验对照', '',
    `| 设定 | 原有成功 | 新增成功 |${comparable ? ' 累计成功 |' : ''}${paired ? ` 原有首次选对 | 新增首次选对 |${comparable ? ' 累计首次选对 |' : ''}` : ''}`,
    `| --- |${' ---: |'.repeat((comparable ? 3 : 2) * (paired ? 2 : 1))}`)
  for (const id of conditionIds) {
    const before = prior.filter(record => record.condition === id)
    const added = records.filter(record => record.condition === id)
    const groups = comparable ? [before, added, [...before, ...added]] : [before, added]
    const cells = groups.map(group => score(group, record => record.outcome === 'escaped'))
    if (paired) cells.push(...groups.map(group => score(group, record => record.firstBranch?.safe)))
    lines.push(`| ${labels[id]} | ${cells.join(' | ')} |`)
  }
  lines.push('', `[原实验报告](${relative(directory, resolve(original, 'REPORT.md'))})`)
}
lines.push('', '## 分局记录', '',
  `| 设定 | 轮次 | ${paired ? `${experiment.hazardOrder ? '防火门打开侧' : '起火侧'} | 首次进入支路 | ` : ''}终局 | 执行动作 | 出口 | 最后错误 |`,
  `| --- | ---: | ${paired ? '--- | --- | ' : ''}--- | ---: | --- | --- |`)
for (const record of records) {
  const linked = record.outcome ? `[${record.outcome}](./${record.id}.json)` : 'pending'
  const branch = record.firstBranch
  const pairedColumns = paired ? `${record.hazardSide ?? record.ignition} | ${branch ? `${branch.exit}（第 ${branch.step} 步）` : '—'} | ` : ''
  lines.push(`| ${labels[record.condition]} | ${record.round} | ${pairedColumns}${linked} | ${record.actions?.length ?? 0} | ${record.end?.exit ?? '—'} | ${record.error ?? '—'} |`)
}
if (failures.size) {
  lines.push('', '## 接口错误', '', ...[...failures].map(([error, count]) => `- \`${error}\` × ${count}`))
}
if (complete.length === 0) {
  lines.push('', '目前没有可计分回合，现有数据只反映接口可用性。')
}
await writeFile(resolve(directory, 'REPORT.md'), lines.join('\n') + '\n')
console.log(JSON.stringify({
  completed: complete.length, planned: records.length, escaped: successful.length,
  responseCount: responses.length, requestCount: attempts.length, errors: Object.fromEntries(failures),
}))
