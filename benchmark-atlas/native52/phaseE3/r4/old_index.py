from common import *
from html import escape
import ast
dest=V/'counterexamples'
r=rows(dest/'disposition.csv')
labels={'full_fit':'Full 动作','limited_fit':'Limited 动作','full_mode':'Full 事件','limited_mode':'Limited 事件','unsolved':'无解','overlap':'共同解','visibility':'可见性','plan_max':'固定方案','time_max':'固定时间','shift':'时间平移'}
names={x['id']:x['name'] for x in rows(V.parent/'sites/scenes.csv')}
html="""<!doctype html><html lang="zh"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>Atlas · R3 反例档案</title><style>body{background:#f6f3eb;color:#173c3a;font:16px/1.5 system-ui;max-width:1360px;margin:auto;padding:24px}a{color:#03675c}article{background:white;padding:15px;border-left:5px solid #b68544}table{border-collapse:collapse;width:100%;background:white}th,td{padding:10px;text-align:left;border-bottom:1px solid #e0dfda}th{position:sticky;top:0;color:white;background:#193d3b}td:first-child{white-space:nowrap}select,input{padding:8px;font:inherit;margin:16px 4px}small{display:block;color:#657773}</style>
<h1>Atlas　/　R3 反例档案</h1>
<article>107 条配对记录、46 条组级记录、7 条统一平移记录。三种统计单位有重叠。点击编号可回看原始样本。组级与场地级链接从首题开始。<p>同参复验仅用于定位渲染问题。修订后使用新种子，旧样本的失败判定保留。</p>
<a href="../../sites/holdout/summary.html">原始图库</a>　<a href="../test/summary.html">R4 独立盲测</a>　<a href="disposition.csv">处置表</a>　<a href="same-world.csv">同参复核</a>　<a href="original.sha256">原始摘要</a></article>
<select id="scope"><option value="">所有类型</option><option value="pair">配对</option><option value="group">组级</option><option value="site">场地</option></select><input type="search" placeholder="场地、编号、问题" id="query"><b id="count"></b><table><thead><tr><th>编号及场地</th><th>原始检查</th><th>对应修订</th><th>同参复验</th></tr></thead><tbody>"""
for x in sorted(r,key=lambda q:q['id']):
 u=x['id'];sid=u[:2];tags='、'.join(labels[y] for y in ast.literal_eval(x['issue']))
 html+=f"""<tr data-type="{x['type']}"><td><a href="{x['link']}">{u}</a><small>{escape(names[sid])}</small></td><td>{tags}</td><td>{escape(x['disposition'])}</td><td>{escape(x['replay'])}</td></tr>"""
html+='''</tbody></table><script>let q=document.querySelector('#query'),s=document.querySelector('#scope')
function filter(){let n=0;for(let r of document.querySelectorAll('tbody tr')){r.hidden=!!((s.value&&s.value!==r.dataset.type)||!r.textContent.toLowerCase().includes(q.value.toLowerCase()));if(!r.hidden)n++}document.querySelector('#count').textContent=n+' 条记录'}s.onchange=q.oninput=filter;filter()</script></html>'''
(dest/'index.html').write_text(html)
