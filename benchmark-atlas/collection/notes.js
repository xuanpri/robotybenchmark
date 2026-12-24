;(()=>{
 const $=id=>document.getElementById(id),key='atlas-collection-v1'
 let notes={},saved=true
 try{notes=JSON.parse(localStorage.getItem(key)||'{}')}catch{saved=false}
 function current(){const a=Atlas.anchor();return a&&{...a,eye:$('eye').value}}
 function render(){
  const a=current();if(!a)return
  $('anchor').textContent=a.id+' · '+a.seconds.toFixed(2)+' s';$('note').value=notes[JSON.stringify(a)]?.text||''
  $('saved').textContent=(saved?'本机保存':'本页暂存，请导出')+' · '+Object.keys(notes).length+' 条'
  $('entries').replaceChildren()
  for(const n of Object.values(notes))if(n.id===a.id&&n.seed===a.seed&&n.mode===a.mode&&JSON.stringify(n.commands)===JSON.stringify(a.commands)){
   const b=document.createElement('button');b.textContent=n.seconds+' s · '+n.eye;b.onclick=()=>{$('eye').value=n.eye;Atlas.seek(n.tick)};$('entries').append(b)
  }
 }
 $('note').onfocus=Atlas.stop;$('eye').onchange=render
 $('note').oninput=()=>{const a=current(),k=JSON.stringify(a),text=$('note').value
  if(text.trim())notes[k]={...a,text};else delete notes[k]
  try{localStorage.setItem(key,JSON.stringify(notes));saved=true}catch{saved=false}
  render()}
 $('export').onclick=()=>{const link=document.createElement('a');link.download='atlas-collection-notes.json';link.href=URL.createObjectURL(new Blob([JSON.stringify({schema:'atlas-collection/v1',annotations:Object.values(notes)},null,2)],{type:'application/json'}));link.click();setTimeout(()=>URL.revokeObjectURL(link.href),1000)}
 window.addEventListener('atlas-frame',render);render()
})()
