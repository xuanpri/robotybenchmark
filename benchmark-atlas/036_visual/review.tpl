<!doctype html><html lang="zh-CN"><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1"><title>36-L2 · 客厅清洁机实验</title>
<style>
*{box-sizing:border-box}body{margin:0;background:#f6f5ef;color:#193939;font:15px/1.65 system-ui,sans-serif;font-variant-numeric:tabular-nums}main,header>div{max-width:1180px;margin:auto;padding:26px 4%}header{background:#133c3c;color:#f9f7ed}header small{color:#eccc94;letter-spacing:.14em}h1{margin:8px 0;font-size:32px}h2{font-size:21px;margin:28px 0 10px}p{margin:6px 0 12px}a{color:#086a6d;margin-right:16px}section{border-radius:12px;background:white;overflow:auto;margin:12px 0}table{width:100%;border-collapse:collapse;text-align:right;white-space:nowrap}th,td{padding:9px 14px;border-bottom:1px solid #e4eae6}th{color:#557272;font-size:13px;background:#edf1eb}th:first-child,td:first-child{text-align:left}tr:last-child td{border:0}button,select{border:1px solid #cfdbd5;background:white;color:#145452;border-radius:6px;padding:7px 10px;font:inherit;cursor:pointer}button:hover,button.on{background:#155553;color:white}button{margin:3px}tr.top{background:#fff6df}.miss{color:#ae4b24}.hit{color:#08745d}#images{display:grid;gap:14px;grid-template-columns:repeat(auto-fit,minmax(min(440px,100%),1fr))}img{width:100%;border-radius:10px;display:block}#images a{margin:0}summary{cursor:pointer}small{font-size:13px}#frames{margin:12px 0}footer{padding:25px 0;color:#426464}
</style>
<header><div><small>OUT-OF-VIEW　/　36-L2　·　CLEANING ROBOTS</small><h1>视觉推演 · 哪条通道最早可以安全推车？</h1><p>Full 24 组　 /　 Limited 3 组　 /　 每组 3 轮 × 3 题　 /　 DMXAPI · gpt-6.2-sol</p></div></header>
<main><a href="predictions.csv">逐题数据 ↗</a><a href="groups.csv">分组结果 ↗</a><a href="protocol.md">实验方案 ↗</a><a href="gallery.html">三维 Gallery ↗</a>
<article>ANALYSIS_HERE</article><h2>Full 前三组的同题复测</h2><p>每项显示通道命中数与最早出发时间平均绝对误差。时间按全部题目计算，越小越好。</p><section id="paired"></section>
<p>Limited 前四帧从机器人视角观察，第 5 秒转向推车。Full 全程看清洁机。两者的初始构图和可见时长都不同。先按 Full 选组再复测，差值可能高估视角影响。</p>
<h2>Full 的历史条件</h2><section id="hist"></section><p>H0 无历史　·　H1 追加往题画面和自身预测　·　H2 再追加正确通道与时间。各轮题目不同，不能仅凭轮次变化判定模型学会了规律。</p>
<h2 id="detail">逐题核对</h2><a id="replay">回放此题 ↗</a><select id="group"></select> <select id="q"></select><div id="frames"></div><div id="images"></div><section id="answer"></section>
<h2>Full 全部排名</h2><p>N2 / N3 为清洁机数量，D0 固定各轨速度，D1 逐机随机速度，P0 常规折返，P1 在第 2 秒额外反向。点击组名查看实际输入。</p>
<details><summary>如何选前三组</summary>校正分 =（命中率 − 1/2）÷（1 − 1/2）。校正分从高到低、时间误差从低到高分别排名，并列取平均名次。两项名次等权平均，越低越好。同分依次优先时间误差更小、校正分更高、组名更靠前的组。</details>
<section id="all"></section><footer id="foot"></footer></main>
<script>
const [rows,ranks,selected,cost]=DATA_HERE
const el=id=>document.getElementById(id)
function table(id,headers,lines){
 el(id).innerHTML='<table><thead><tr>'+headers.map(h=>'<th>'+h+'</th>').join('')+'</tr></thead><tbody>'+lines.map((l,i)=>'<tr class="'+(id==='all'&&i<3?'top':'')+'">'+l.map(t=>'<td>'+t+'</td>').join('')+'</tr>').join('')+'</tbody></table>'
}
const subset=(g,v='full',i=0)=>rows.filter(r=>r.group.startsWith(g)&&r.view===v&&(!i||r.round===i))
const sum=(a,k)=>a.reduce((s,r)=>s+r[k],0)
const fmt=a=>sum(a,'hit')+'/'+a.length+'　'+(sum(a,'error')/a.length).toFixed(2)+' s'
const link=g=>'<button onclick="showgroup(this.textContent)">'+g+'</button>'
table('paired',['组别','Full','Limited','命中数变化','时间误差变化'],selected.map(g=>{const a=subset(g),b=subset(g,'limited');return [link(g),fmt(a),fmt(b),sum(b,'hit')-sum(a,'hit'),((sum(b,'error')-sum(a,'error'))/9).toFixed(2)+' s']}))
table('hist',['历史','第 1 轮','第 2 轮','第 3 轮','合计'],['H0','H1','H2'].map(g=>[g,...[1,2,3,0].map(i=>fmt(subset(g,'full',i)))]))
table('all',['组别','排名','通道命中','安全','最早且安全','校正分','时间 MAE','平均名次','第 1 轮','第 2 轮','第 3 轮'],ranks.map((r,i)=>[link(r.group),i+1,r.hits+'/9',sum(subset(r.group),'safe')+'/9',sum(subset(r.group),'exact')+'/9',r.adjusted.toFixed(3),r.mae.toFixed(2)+' s',r.rankMean,...[1,2,3].map(j=>fmt(subset(r.group,'full',j)))]))
const group=el('group'),q=el('q')
ranks.forEach(r=>group.add(new Option(r.group,r.group)))
for(let i=0;i<9;i++)q.add(new Option('第 '+(1+Math.floor(i/3))+' 轮 · 第 '+(1+i%3)+' 题',i))
let t=5
function draw(){
 const g=group.value,i=+q.value,a=rows.filter(r=>r.group===g&&(r.round-1)*3+r.chain-1===i)
 el('replay').href='gallery.html#'+g+'-'+i;el('frames').replaceChildren()
 for(const s of [0,1,2,3,5]){const b=document.createElement('button');b.textContent=s+' 秒';b.className=t===s?'on':'';b.onclick=()=>{t=s;draw()};el('frames').append(b)}
 el('images').innerHTML=a.map(r=>{const src='frames/'+r.view+'/'+g.slice(2)+'/'+i+'/'+t+'.png';return '<a target="_blank" href="'+src+'">'+r.view.toUpperCase()+'　·　'+t+' 秒<img src="'+src+'"></a>'}).join('')
 table('answer',['视角','预测通道','正确通道','预测时间','最早出发','绝对误差','安全通过','输入记录'],a.map(r=>[r.view.toUpperCase(),'<b class="'+(r.hit?'hit':'miss')+'">'+r.pick+'</b>',r.winner,r.time+' s',r.gold.toFixed(2)+' s',r.error.toFixed(2)+' s',r.safe?'是':'否','<a href="'+r.view+'/'+g+'/'+i+'.request.json">查看</a>']))
}
function showgroup(g){group.value=g;draw();el('detail').scrollIntoView()}
window.onhashchange=()=>{const [g,i]=location.hash.slice(1).split('-');if(ranks.some(r=>r.group===g)){q.value=i;showgroup(g)}}
const [key,trial]=location.hash.slice(1).split('-')
if(ranks.some(r=>r.group===key)){group.value=key;q.value=trial;setTimeout(()=>el('detail').scrollIntoView(),100)}
group.onchange=q.onchange=draw;draw()
el('foot').textContent='243 条有效响应　·　接口返回费用合计 ¥'+cost.toFixed(4)+'　·　每种运动条件共 9 道题。历史条件复用相同世界。'
</script></html>
