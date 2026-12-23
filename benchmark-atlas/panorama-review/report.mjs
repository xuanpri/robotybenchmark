import {readFileSync,writeFileSync} from 'node:fs'
import {targetNames} from './targets.js'
import {belowFloor,visibleCounts} from './visibility.js'
const data=JSON.parse(readFileSync(new URL('visibility.json',import.meta.url),'utf8'))
const lines=['# 单全景逐关检查','','在每关种子 0 的 Oracle 展示轨迹上，以 4 Hz 从初始帧测至终局，含转身、选路、等待和执行。每个时刻只从一个固定光心渲染 Full。下表链接打开本关最弱时刻。','','在 512 × 320 图像中对真实任务目标单独替换材质，计单通道差超过 10 的像素。沿用旧版的筛查下限（合计 32、单目标 12）。表列各目标跨整段回放的最低值，各列的最低值可以发生在不同时刻。火灾出口的烟雾为零时，单独检查对应出口框和标志；原始记录保留烟雾零值和出口像素两个字段。','','|关卡|帧数|检查目标（依次）|各目标最低像素|低于下限帧|','|---|---:|---|---|---:|']
let n=0,bad=0
for(const [key,{rows}] of Object.entries(data)){
 const [id,l]=key.split('-'),names=targetNames(id,Number(l))
 if(rows.some(r=>r.targets.length!==names.length))throw Error('Target count differs: '+key)
 const counts=rows.map(visibleCounts)
 const min=names.map((_,i)=>Math.min(...counts.map(v=>v[i])))
 const i=counts.findIndex(v=>Math.min(...v)===Math.min(...min))
 const fails=rows.filter(belowFloor).length
 lines.push('|['+key+'](../gallery-panorama-review.html#'+key+'@'+rows[i].t+')|'+rows.length+'|'+names.join(' / ')+'|'+min.join(' / ')+'|'+fails+'|')
 n+=rows.length;bad+=fails
}
lines.push('','共 '+n+' 帧，低于下限 '+bad+' 帧。这个检查覆盖展示轨迹。跨种子、其他行动路线、运动方向或细小色差能否被人或模型读出，需分别验证。','','[逐帧计数](visibility.json) · [20 个提交时刻的画面](decision-frames.jpg) · [批注与后续造景](README.md)')
writeFileSync(new URL('VISIBILITY.md',import.meta.url),lines.join('\n')+'\n')
