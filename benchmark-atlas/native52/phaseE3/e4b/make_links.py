from pathlib import Path
f=Path('test/summary.html')
s=f.read_text()
if 'id="confirmLink"' not in s:
 s=s.replace('</header>', '<a href="anchor-counts.csv">单帧对照</a><a id="confirmLink" href="../confirm/summary.html">后续六场复验 ↗</a></header>')
 s=s.replace("const grid=el('grid')", """el('confirmLink').href='../confirm/summary.html'+(['07','17','29','43','50','52'].includes(id)?'#'+k:'')
 const grid=el('grid')""")
 f.write_text(s)
