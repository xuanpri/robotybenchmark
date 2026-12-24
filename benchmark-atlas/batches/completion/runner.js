import {world,checkWork,tasks,batches} from './tasks'
import {createEpisode} from '../../../benchmark-stage1/src/runner'
export {tasks,batches}
export function initial(){return {t:0,stage:'look',status:'running',events:[],covered:null,tool:null,locked:null}}
export function legal(w,s){
 if(s.status!=='running')return []
 if(s.stage==='look')return ['observe']
 if(s.stage==='seen')return ['prepare']
 if(s.stage==='deliver')return ['deliver']
 if(s.stage==='relay')return ['wait','finish']
 if(w.kind==='tools'&&w.l2&&s.tool===null)return ['insulated','bare']
 if(w.family==='ice'&&w.l2&&s.chilled===undefined)return ['cold0','cold1']
 if(s.stage==='nozzle')return ['wait','nozzle0','nozzle1']
 if(s.stage==='trigger')return ['wait','trigger']
 const two=w.l2||w.family==='coffee'||['exit','route'].includes(w.kind)&&w.family!=='collapse'
 const actions=two?['left','right']:['left']
 if(w.kind==='cover'&&w.l2&&s.covered===null)actions.push('cover0','cover1')
 return ['wait',...actions.filter(a=>!s.events.some(e=>e.ok&&a===(e.lane?'right':'left')))]
}
export function duration(w,s,a){
 if(a==='prepare')return 2
 if(w.l2&&w.family==='lock'&&a==='deliver')return 4
 if(w.family==='power'&&(a==='left'||a==='right'))return 3
 if(a==='deliver'&&w.kind==='exit')return Math.max(2,Math.ceil(w.times[0]-s.t)+1)
 if(a==='deliver'&&w.family==='lift'&&s.events.length)return Math.max(1,Math.ceil(w.times[s.events[0].lane]-s.t))+1
 if(a==='deliver'||a==='finish')return 2
 if(a==='left'||a==='right'){
  if(w.kind==='bypass'&&a==='right')return 7
  if(w.kind==='route'||w.kind==='bypass'||w.kind==='stage')return a==='left'?3:2
  return w.family==='ice'&&a==='right'?2:1
 }
 return 1
}
export function next(w,s,a){
 const end=s.t+duration(w,s,a),n={...s,t:end,events:[...s.events]}
 if(end>18)return {...n,status:'timeout'}
 if(a==='observe')n.stage='seen'
 else if(a==='prepare')n.stage='work'
 else if(a==='insulated'||a==='bare')n.tool=Number(a==='insulated')
 else if(a.startsWith('cold'))n.chilled=+a.at(-1)
 else if(a.startsWith('cover')){n.covered=+a.at(-1);if(end>8.7)n.status='failure'}
 else if(a==='deliver'){
  if(w.l2&&w.family==='lock'){
   const [first,second]=s.events
   n.status=first?.ok&&second?.ok&&first.lane!==second.lane&&end-second.end>=4?'success':'failure'
  }else n.status='success'
 }
 else if(a!=='wait'){
  const lane=a==='trigger'?s.locked:a.startsWith('nozzle')?+a.at(-1):Number(a==='right')
  if(w.family==='coffee'&&w.l2&&s.locked===null){n.locked=lane;n.stage='nozzle';return n}
  if(w.kind==='probe'&&w.l2&&s.locked===null){n.locked=lane;n.stage='trigger';return n}
  const ok=checkWork(w,s,lane,s.t,end,a)
  n.events.push({lane,ok,end,action:a,tool:s.tool})
  if(!ok)n.status='failure'
  else if(a==='finish')n.stage='deliver'
  else if(w.l2&&w.kind==='stage'&&lane===1)n.stage='relay'
  else if(w.l2&&['both','tools','cover'].includes(w.kind)&&n.events.length===1)n.stage='work'
  else n.stage='deliver'
 }
 return n
}
export function session(id,seed){
 const w=world(id,seed),history=[];let s=initial()
 const all=['observe','prepare','wait','left','right','deliver','finish','trigger','bare','insulated','cover0','cover1','cold0','cold1','nozzle0','nozzle1']
 const ep=createEpisode({tickUs:1000000,deadlineTick:18,actions:all.map(id=>({id,durationTicks:duration(w,s,id),maxDurationTicks:18})),open:()=>({
 read:()=>({observation:{},view:{}}),inspect:()=>s,readLegacyTrace:()=>[],accepts:a=>legal(w,s).includes(a),
 advance(a,dt,end){const before=s;s=next(w,s,a);s={...s,t:end,status:end===18&&s.status==='running'?'timeout':s.status};history.push({a,before,after:s});return {tick:end,outcome:s.status,samples:[],events:s.status==='running'?[]:[{tick:end,kind:s.status==='failure'?'physical_failure':s.status,name:s.status}]}}
 })},'partial')
 return {w,history,state:()=>s,actions:()=>legal(w,s),step:a=>ep.agent.execute({id:a,durationTicks:duration(w,s,a)})}
}
export function solution(w){
 const cache=new Map()
 function visit(s){
  if(s.status!=='running')return s.status==='success'?[]:null
  if(s.t>=18)return null
  const key=JSON.stringify(s);if(cache.has(key))return cache.get(key)
  let best=null
  for(const a of legal(w,s)){
   const tail=visit(next(w,s,a))
   if(tail&&(!best||tail.length+1<best.length))best=[a,...tail]
  }
  cache.set(key,best);return best
 }
 return visit(initial())
}
export function replay(id,seed,manual=false){
 const e=session(id,seed)
 if(!manual){const plan=solution(e.w);if(!plan)throw Error('No solution '+id+'/'+seed);for(const a of plan)e.step(a);if(e.state().status!=='success')throw Error('Replay diverged')}
 return e
}
export function caption(w,a){
 if(w.l2&&w.family==='rail'&&a==='prepare')return '到装货位接手推车'
 if(w.l2&&w.family==='lock'&&a==='deliver')return '穿过联络闸并驶出对岸闸室'
 return ({nozzle0:'近喷嘴接液',nozzle1:'远喷嘴接液',cold0:'将左份送上保冷滑柜',cold1:'将右份送上保冷滑柜',observe:'观察动态过程',prepare:w.prep,wait:'等待一秒',left:w.operations[0],right:w.operations[1],finish:'从中继位完成后段',trigger:'触发测量',bare:'选金属夹钳',insulated:'选隔热夹钳',cover0:'先遮盖外侧衣物',cover1:'先遮盖内侧衣物',deliver:({milk:'把热奶送到杯位',coffee:'取出接好的杯',ice:'送入封盒口',lift:'进入到站轿厢',rail:'推车进入收货棚',lock:'浮台驶出闸口',press:'收取加工托盘',forge:'将工件落模',arms:'松爪完成移交',gear:'锁紧导套',orchard:'放果入筐',shade:'锁止卷帘',spray:'干箱送达',swing:'推车驶出维护道',pinball:'收回接球器',bath:'确认阀门停水',laundry:'衣物送回室内',feeder:'收取接料碗',smoke:'走出模型出口',garage:'驶上出口坡',collapse:'驶出拱架区',power:'接收升降台物资',pendulum:'收回测量滑座',coaster:'收回接车轨',fluid:'将量杯送上杯架',queue:'通过共用扫描口'})[w.family]})[a]
}
