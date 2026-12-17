import { variants,period as shortPeriod,calibration as shortCalibration,longPeriod,longCalibration,makeRun,move,slots,tolerance } from './layout'
import { createBoard,type View } from './scene'

const params=new URLSearchParams(location.search)
const variant=variants[Number(params.get('track'))-1]
const extended=!!variant || params.get('v')==='2' || document.body.dataset.version==='2'
if(document.body.dataset.gallery){
  const menu=document.createElement('footer')
  menu.textContent='Track'
  ;['V2 original',...variants.map(v=>v.name)].forEach((name,i)=>{
    const button=document.createElement('button')
    button.textContent=name
    button.setAttribute('aria-pressed',String(i===Number(params.get('track'))))
    button.onclick=()=>location.search='?track='+i
    menu.append(button)
  })
  document.querySelector('main')!.prepend(menu)
}
const period=variant ? 19 : extended ? longPeriod : shortPeriod
const calibration=extended ? longCalibration : shortCalibration
const runFor=(speed:number)=>makeRun(speed,extended,variant)
const {render}=createBoard(document.querySelector('canvas')!,1400,extended,variant)
if(extended){
  document.querySelector('small')!.textContent=variant?.name ?? 'V2 · LONG COURSE'
  document.querySelector('#rear')!.removeAttribute('hidden')
  document.querySelector('#legend')!.removeAttribute('hidden')
}
const slider=document.querySelector<HTMLInputElement>('#time')!
const speed=document.querySelector<HTMLInputElement>('#speed')!
const play=document.querySelector('#play')!
const views=document.querySelectorAll<HTMLButtonElement>('[data-view]')
const controls=document.querySelectorAll<HTMLButtonElement>('[data-slot]')
const trials=[...calibration.map(runFor),runFor(+speed.value)]
const target=calibration.length

const duration=period*trials.length
slider.max=String(duration)
let view:View='both'
let time=0, playing=false, last=0, pending=0
let orders:{at:number,x:number,to:number}[]=[]
function catcherAt(t:number){
  const order=orders.filter(o=>o.at<=t).at(-1)
  return order ? move(order.x,order.to,t-order.at) : 0
}
function draw(t:number) {
  time=t
  slider.value=String(t)
  const pass=Math.min(target,Math.floor(t/period))
  const run=trials[pass]
  const local=t-pass*period
  const active=pass===target
  const catcher=active ? catcherAt(Math.min(local,run.arrival)) : 0
  const ball=run.at(local)
  const caught=Math.abs(catcher-ball.x)<=tolerance
  const elapsed=Math.max(0,local-run.arrival)
  const lower=Math.min(1.60,elapsed*3.2)
  ball.y-=caught ? lower : Math.min(2.13,4.905*elapsed*elapsed)
  controls.forEach((button,i)=>{
    button.disabled=!active || local>=run.arrival
    button.setAttribute('aria-pressed',String(active && orders.filter(o=>o.at<=local).at(-1)?.to===slots[i]))
  })
  document.querySelector('output')!.textContent=t.toFixed(2)+' / '+duration+' s'
  const status=active ? 'Target' : 'Calibration '+(pass+1)+' / '+target
  const gate=run.splits.filter(t=>local>=t).length
  const progress=extended && gate && local<run.first ? ' · Gate '+gate+' / 6' : ''
  document.querySelector('#phase')!.textContent=status+progress+(local>=run.arrival ?
    ' · S'+run.slot+(active ? (caught?' Caught':' Missed'):'') : '')
  const result=local>=run.arrival ? run.slot : undefined
  const describe=(r:typeof run)=>extended
    ? r.choices.map(up=>up?'A':'S').join('')
    : r.choices.map(up=>up?'Arc':'Straight').join(' → ')
  const history=document.querySelector('#history')!
  history.textContent=trials.slice(0,Math.min(target,pass+Number(result!==undefined)))
    .map(r=>describe(r)+' → S'+r.slot).join('  /  ')
  const outcome=document.querySelector('#result')!
  outcome.textContent=result===undefined ? '' :
    describe(run)+' Actual exit S'+result+(active ? (caught?' Caught':' Missed'):' Calibration complete')
  outcome.classList.toggle('shown',result!==undefined)
  render({ball,catcher,target:active,lower,result},view)
}
function selectView(next:View) {
  view=next
  document.querySelector('main')!.classList.toggle('both',view==='both')
  views.forEach(button=>button.setAttribute('aria-pressed',String(button.dataset.view===view)))
  draw(time)
}
function tick(now:number) {
  draw(Math.min(duration,time+Math.max(0,now-last)/1000))
  last=now
  if(time>=duration) toggle(false)
  else pending=requestAnimationFrame(tick)
}
function toggle(active:boolean) {
  if(active===playing) return
  cancelAnimationFrame(pending)
  playing=active
  play.textContent=playing?'Pause':'Play'
  if(active) {
    if(time===duration) { orders=[]; draw(0) }
    last=performance.now()
    pending=requestAnimationFrame(tick)
  }
}
function blind(){
  toggle(false)
  draw(target*period+trials[target].second)
}
function replay(start:number){
  orders=[]
  draw(start)
  toggle(true)
}
controls.forEach((button,i)=>button.onclick=()=>{
  const at=time-target*period
  const x=catcherAt(at)
  orders=orders.filter(o=>o.at<at)
  orders.push({at,x,to:slots[i]})
  draw(time)
})
speed.oninput=()=>{
  trials[target]=runFor(+speed.value)
  orders=[]
  document.querySelector('#value')!.textContent=speed.value
  blind()
}
play.addEventListener('click',()=>toggle(!playing))
slider.oninput=()=>{toggle(false);draw(+slider.value)}
document.querySelector('#blind')!.addEventListener('click',blind)
document.querySelector('#branch')!.addEventListener('click',()=>{
  toggle(false)
  draw(target*period+trials[target].first+.17)
})
document.querySelector('#finish')!.addEventListener('click',()=>{
  toggle(false)
  draw(target*period+trials[target].arrival+.85)
})
document.querySelector('#fork')!.addEventListener('click',()=>{
  toggle(false)
  const run=trials[target]
  draw(target*period+run.splits[0]+.3)
})
views.forEach(button=>button.onclick=()=>selectView(button.dataset.view as View))
let rearIndex=2
document.querySelector('#rear')!.addEventListener('click',()=>{
  toggle(false)
  draw(target*period+trials[target].splits[rearIndex]+.34)
  rearIndex=rearIndex===5 ? 2 : rearIndex+1
})
document.querySelector('#reset')!.addEventListener('click',()=>replay(0))
document.querySelector('#target')!.addEventListener('click',()=>replay(target*period))
time=target*period+(extended ? trials[target].splits[2]+.36 : trials[target].first+.17)
selectView(view)
