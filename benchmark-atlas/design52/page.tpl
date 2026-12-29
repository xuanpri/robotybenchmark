<!doctype html><html lang="zh-CN"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>52 场景实验设计总表</title>
<style>
*{box-sizing:border-box}body{margin:0;background:#f6f5ef;color:#163d3c;font:15px/1.65 system-ui,sans-serif}header{background:#153f3c;color:#fff;padding:28px 4%}h1{margin:4px 0}small{color:#efc993;letter-spacing:2px}main{margin:20px 4%}nav{display:flex;flex-wrap:wrap;gap:12px;align-items:center}a{color:#14716a}input,select,button{font:inherit;color:inherit;border:1px solid #bccdc7;background:white;border-radius:7px;padding:7px 11px}button,summary{cursor:pointer}article{background:white;margin:10px 0;border:1px solid #dee4df;border-radius:10px}summary{display:grid;grid-template-columns:46px 1fr 1.6fr 1.6fr 100px;gap:14px;align-items:center;padding:14px}summary:hover{background:#edf4ee}summary strong{color:#996020}section{display:grid;grid-template-columns:repeat(2,1fr);padding:0 20px 15px;gap:8px 24px}section div{padding:7px 0;border-top:1px solid #e0e8e3}label{display:block;color:#53756d;font-size:13px}.tag{font-size:13px;color:#95531d}details[open] summary{background:#eaf2ee}.wide{grid-column:1/-1}#count{font-weight:bold}aside{padding:15px 0} @media(max-width:810px){summary{grid-template-columns:35px 1fr}section{grid-template-columns:1fr}summary span{grid-column:2}}@media print{nav{display:none}article{break-inside:avoid}}
</style>
<header><small>OUT-OF-VIEW　 /　 DESIGN 52</small><h1>52 场景实验设计总表</h1>H1 历史无答案　·　D1 逐题随机　·　N2 / N3 × P0 / P1 × Full / Limited　·　每组 3 轮 × 3 题</header>
<main><nav><a href="variables52.csv">总表 CSV</a><a href="plan.csv">3,744 条计划</a><a href="README-atlas-design52.md">运行与回传指南</a><a href="protocol.md">验收规范</a><a href="history.csv">历史记录</a></nav>
<aside>每场景计划 72 次。27、36 可离线检查冻结输入，其余 50 个仍需开发或修订。尚未开展本轮全量调用。点击任一行查看动作、目标、隐藏演化和反事实检查。所有规则仅供研究者使用。</aside>
<nav><input id="q" placeholder="按编号、场景或动作搜索"><select id="filter"><option value="">全部场景</option><option>Pilot</option><option>扩展</option><option>实验样例</option><option>待实现</option><option>旧预测版待改</option></select><button id="expand">全部展开</button><span id="count"></span></nav>
<p>编号　 /　 场景　 /　 N2 → N3　 /　 P1 可见异常　 /　 状态</p><div id="list"></div></main>
<script>
const data=DATA_HERE,$=id=>document.getElementById(id)
let opened=false
function update(){
const rows=data.filter(r=>(!$('filter').value||[r.批次,r.状态].includes($('filter').value))&&Object.values(r).join(' ').includes($('q').value.trim()))
$('count').textContent=rows.length+' 个场景'
$('list').innerHTML=rows.map(r=>'<article><details '+(opened?'open':'')+'><summary><strong>'+r.ID+'</strong><b>'+r.场景+'</b><span>'+r['N2 → N3']+'</span><span>'+r['P1 早期可见异常']+'</span><span class="tag">'+r.状态+' ＋</span></summary><section>'+Object.entries(r).slice(2).map(([k,v])=>'<div class="'+(k.startsWith('原动作')?'wide':'')+'"><label>'+k+'</label>'+v+'</div>').join('')+'</section></details></article>').join('')
}
$('expand').onclick=()=>{opened=!opened;$('expand').textContent=opened?'全部收起':'全部展开';update()}
$('filter').onchange=$('q').oninput=update;update()
</script></html>
