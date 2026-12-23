import assert from 'node:assert/strict'
import {createHash} from 'node:crypto'
import {readFileSync,writeFileSync} from 'node:fs'
import {catalog} from '../src/tasks.js'
import {bundle,root} from './browser.mjs'
const read=p=>JSON.parse(readFileSync(root+p)),levels=read('evidence/levels.json'),base=read('evidence/baselines.json')
const visualSource=createHash('sha256').update(await bundle('visual-level.js','Audit')).digest('hex')
const reasonNames={
 SHARED_POLICY:'存在共用成功策略',NO_HISTORY_WITNESS:'可见历史不足以确定成功操作',
 WEAK_RENDERED_HISTORY:'两段可见历史的像素差异不足',VISIBLE_TARGET_IN_BLIND_BAY:'受限视角看得到目标',
 INSUFFICIENT_FULL_TARGET_PIXELS:'全视角目标总像素不足',INSUFFICIENT_INDIVIDUAL_TARGET_COVERAGE:'部分时刻缺少单个目标的充分像素',
 NO_FULL_CONTROL:'全视角未能区分隐藏过程',NO_IMAGE_HISTORY_WITNESS:'图像历史无法支持成功策略',
 VARIABLE_BLIND_FRAME:'等待期间受限画面发生变化',HIDDEN_PIXEL_MISMATCH:'末观测或后续受限画面不同',
 NO_VISIBLE_HIDDEN_EVOLUTION_IN_FULL:'全视角下单个成员缺少可辨的变化',
}
const lines=['# 逐关结果','','下表的资格对应每关选出的对照成员。Oracle 列为每关八个登记种子实际回放的成功次数。研究者可以在 Gallery 中切换到同关的其他种子，成员标签随之更新。','',
 '| 场景 | 难度 | 演化机制 | 决策 | 可交互 | Oracle | Headless | Visual | 图版 / 回放 | 未通过项 |',
 '|---|---|---|---|---|---|---|---|---|---|']
const statusCounts={},stats={templates:catalog.length,levels:levels.length,seedRuns:0,distinctObservableBehaviors:0,branches:0,oracleWins:0,headlessPairs:0,visualPairs:0,renderedPairedTicks:0,statusCounts,baselineWins:{}}
for(const row of levels){
 const dir='evidence/levels/'+row.id+'-'+row.level+'/',report=read(dir+'validation.json'),v=read(dir+'visual.json'),meta=catalog.find(r=>r.id===row.id)
 assert.equal(v.source,visualSource,dir+'requires a new render run')
 assert.deepEqual(v.members??null,row.certificate)
 const png=readFileSync(root+dir+'figure.png'),cover=readFileSync(root+dir+'cover.png')
 assert.equal(png.readUInt32BE(16),2240);assert.equal(png.readUInt32BE(20),1280)
 assert.equal(cover.readUInt32BE(16),1280);assert.equal(cover.readUInt32BE(20),800)
 const head=Boolean(row.certificate),visual=v.status==='VISUAL_VALIDATED'
 const reasons=head?v.reasons:row.id==='clean'?['SHARED_POLICY']:['NO_HISTORY_WITNESS']
 stats.headlessPairs+=Number(head);stats.visualPairs+=Number(visual)
 stats.seedRuns+=report.rows.length;stats.branches+=row.branches;stats.oracleWins+=row.wins;stats.renderedPairedTicks+=v.frames.length
 stats.distinctObservableBehaviors+=new Set(report.rows.map(r=>JSON.stringify([r.full,r.branches]))).size
 statusCounts[v.status]=(statusCounts[v.status]??0)+1
 const decision=row.level===1?meta.l1:meta.l2
 lines.push('| '+[meta.en,'L'+row.level,meta.mechanism,decision,'是',row.wins+'/8',head?'✓':'—',visual?'✓':'—',
  '[PNG]('+dir+'figure.png) · [WebM]('+dir+'oracle.webm)',reasons.map(k=>reasonNames[k]??k).join('；')||'通过当前协议'].join(' | ')+' |')
}
for(const r of base)for(const [key,n] of Object.entries(r.wins))stats.baselineWins[key]=(stats.baselineWins[key]??0)+n
stats.baselineEpisodes=4*stats.seedRuns
stats.legacy={}
for(const split of ['dev','frozen']){
 const a=read('evidence/calibration/'+split+'.json')
 stats.legacy[split]={pairs:a.pairs.length,visualWorlds:2*a.pairs.filter(r=>r.status==='VISUAL_VALIDATED').length,pairedTicks:a.pairs.reduce((n,r)=>n+r.frames.length,0)}
}
const summary=[
 '共 '+stats.levels+' 个交互关卡，'+stats.seedRuns+' 次 Oracle 成功回放，'+stats.branches.toLocaleString('en-US')+' 条可达提交分支。按完整结构化全观测及分支结果在各关内去重，共 '+stats.distinctObservableBehaviors+' 种行为记录。',
 '其中 '+stats.headlessPairs+' 个关卡建立了完整的 headless 对照证书，'+stats.visualPairs+' 对通过渲染协议（'+2*stats.visualPairs+' 个成员）。新关卡全部属于开发集。',
]
lines.splice(2,0,...summary,'')
lines.push('','[完整分支、可行窗口与逐目标像素证据](evidence/levels/) · [基线结果](evidence/baselines.json) · [汇总 JSON](evidence/release.json)')
writeFileSync(root+'RESULTS.md',lines.join('\n')+'\n')
writeFileSync(root+'evidence/release.json',JSON.stringify({...stats,visualSource},null,2)+'\n')
const artifactHashes={}
for(const row of levels){
 const prefix='evidence/levels/'+row.id+'-'+row.level+'/'
 for(const name of ['figure.png','cover.png','limited.jpg','oracle.webm','oracle.json','validation.json','visual.json','baselines.json']){
  const file=prefix+name
  artifactHashes[file]=createHash('sha256').update(readFileSync(root+file)).digest('hex')
 }
}
writeFileSync(root+'evidence/artifact-sha256.json',JSON.stringify(artifactHashes,null,2)+'\n')
console.log(JSON.stringify(stats))
