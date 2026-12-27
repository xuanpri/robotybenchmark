import {studio} from './scene'
import {trial} from './design'
export const draw=studio()
export {trial}
const $=id=>document.getElementById(id)
const state={n:3,d:1,h:0,q:0},config={n:['N2　双盘','N3　三盘'],d:['D0　固定参数','D1　随机参数'],q:['题 1','题 2','题 3'],h:['H0　无历史','H1　无答案','H2　有答案']}
let t=0,zoom=false,job,playing=false,last,notes=[],mode=0
try{notes=JSON.parse(localStorage.oven001||'[]')}catch{}
function button(parent,name,fn){
 const b=document.createElement('button');b.textContent=name;b.onclick=fn;$(parent).append(b);return b
}
for(const [k,labels] of Object.entries(config))labels.forEach((label,i)=>button(k,label,()=>{
 state[k]=k==='n'?i+2:i
 if(k==='h')info();else load()
}))
function labels(){
 for(const k of Object.keys(config))Array.from($(k).children).forEach((b,i)=>b.classList.toggle('sel',state[k]===(k==='n'?i+2:i)))
}
function copy(c,j,time,p,z,w){c.getContext('2d').drawImage(draw(j,time,p,z,w),0,0,c.width,c.height)}
function render(){
 for(let i=0;i<2;i++)if(mode!==2-i)copy($('p'+i),job,t,!!i,zoom,1024)
 $('time').value=t;$('clock').textContent=t.toFixed(2)+' / '+job.end+' s'
 $('phase').textContent=t<=3?'观察期 · 0–3 秒':'预测后 · 仅供审阅'
 $('ref').textContent=key()+'　'+t.toFixed(2)+' 秒'
}
function stop(){playing=false;$('play').textContent='▶ 播放'}
function seek(u){stop();t=Math.min(job.end,Math.max(0,u));render()}
function tick(now){
 if(!playing)return
 t=Math.min(job.end,t+(now-last)*Number($('speed').value)/1000);last=now
 render();if(t>=job.end)stop();else requestAnimationFrame(tick)
}
$('play').onclick=()=>{if(playing){stop();return}if(t>=job.end)t=0;playing=true;last=performance.now();$('play').textContent='Ⅱ 暂停';requestAnimationFrame(tick)}
$('time').oninput=e=>seek(+e.target.value)
$('back').onclick=()=>seek(t-.25);$('forward').onclick=()=>seek(t+.25)
$('round').onchange=()=>load()
$('mode').onchange=()=>{mode=$('mode').selectedIndex;$('grid').classList.toggle('single',!!mode);$('f0').hidden=mode===2;$('f1').hidden=mode===1;render();info()}
$('zoom').onclick=()=>{zoom=!zoom;$('zoom').textContent=zoom?'返回全景':'放大炉口';render()}
$('reveal').onclick=()=>{$('answer').hidden=!$('answer').hidden;$('reveal').textContent=$('answer').hidden?'查看答案':'收起答案'}
function key(){return 'N'+state.n+' D'+state.d+' R'+($('round').selectedIndex+1)+' Q'+(state.q+1)}
function history(){
 $('old').replaceChildren()
 if(!$('archive').open||!state.h)return
 for(let i=0;i<$('round').selectedIndex;i++){
 const j=trial(state.n,state.d,i*3+state.q)
 for(const p of mode?[mode-1]:[0,1]){
 const title=document.createElement('p');title.textContent='第 '+(i+1)+' 轮　P'+p+(state.h===2?'　答案 '+j.winner+' 号 / '+j.gold.toFixed(2)+' 秒':'')
 const strip=document.createElement('div');strip.className='oldset';$('old').append(title,strip)
 for(let u=0;u<4;u++){const c=document.createElement('canvas');c.width=512;c.height=320;copy(c,j,u,!!p,false,512);strip.append(c)}
 }
 }
}
$('archive').ontoggle=history
function info(){
 labels();const prev=$('round').selectedIndex
 $('history').textContent=['只提供本题 0、1、2、3 秒全景和公共参考色样。','追加同一序列的往题观察与模型预测，不透露正解。','追加同一序列的往题观察、模型预测与正确盘号和时间。'][state.h]
 $('details').textContent=(state.d?'每盘单独抽取初始熟度、加热速率与膨胀曲线。':'01 分段加热版 · 开发种子 '+job.seed+(job.n===3?' · 三盘扩展':'')+'。')+(prev?'':'首轮三组输入一致。')+' 审阅时两侧同步，实验中分别输入。'
 $('archive').hidden=!prev||!state.h;history()
}
function load(){
 job=trial(state.n,state.d,$('round').selectedIndex*3+state.q)
 $('time').max=job.end;$('keys').replaceChildren()
 for(const i of [0,1,2,3])button('keys',i+' 秒',()=>seek(i))
 button('keys','首盘金黄',()=>seek(job.gold));button('keys','继续加热',()=>seek(job.end))
 $('answer').hidden=true;$('reveal').textContent='查看答案'
 $('answer').textContent='最先成熟　'+job.winner+' 号　｜　'+job.pans.map((p,i)=>(i+1)+' 号 '+p.gold.toFixed(2)+' 秒').join('　')
 seek(0);info();comments()
}
function comments(){
 $('count').textContent='已保存 '+notes.length+' 条 · 当前浏览器本地';$('comments').replaceChildren()
 for(const x of notes.filter(x=>x.key===key()))button('comments',x.view+' '+x.t.toFixed(2)+'s　'+x.note,()=>{zoom=x.zoom;state.h=x.H;$('mode').selectedIndex=['P0/P1','P0','P1'].indexOf(x.view);$('mode').onchange();$('zoom').textContent=zoom?'返回全景':'放大炉口';seek(x.t)})
}
$('add').onclick=()=>{
 const note=$('note').value.trim();if(!note)return;stop()
 notes.push({key:key(),view:['P0/P1','P0','P1'][mode],H:state.h,t:+t.toFixed(2),zoom,note})
 $('note').value='';comments()
 try{localStorage.oven001=JSON.stringify(notes)}catch{$('count').textContent='本地保存不可用，请导出批注'}
}
$('save').onclick=()=>{
 const a=document.createElement('a');a.href=URL.createObjectURL(new Blob([JSON.stringify(notes,null,2)],{type:'application/json'}));a.download='001_gallery-notes.json';a.click();setTimeout(()=>URL.revokeObjectURL(a.href),2000)
}
document.onkeydown=e=>{if(['TEXTAREA','SELECT','INPUT','BUTTON'].includes(e.target.tagName))return
 if(e.code==='Space'){e.preventDefault();$('play').click()}
 if(e.key==='ArrowLeft')seek(t-.25);if(e.key==='ArrowRight')seek(t+.25)}
load()
