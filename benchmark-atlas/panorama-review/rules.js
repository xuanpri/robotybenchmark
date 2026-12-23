// These descriptions are outside the sensor canvas and use the existing wins() predicates.
export function rule(id,level){
 const both=level===2
 switch(id){
  case 'conveyor':return both?'两件包裹共用进料带。橙带件是提交时机的目标；比较完成拨杆时两件的线路进度：蓝带件领先选远线，否则选近线。分支是拨杆的选择。':'跟踪唯一的橙带包裹，预估它到达分流位置的时刻，提前拨近线。'
  case 'train':return both?'车身决定何时登车，道岔指针决定去哪里。看指针端相对于固定刻线的方向：登车动作完成时，道岔相位超过 0.72 需在二号台，否则在一号台。过天桥需 8 秒，登车需 4 秒。':'提前走到一号站台，登车动作结束时列车须停稳。'
  case 'rotary':return both?'主盘的橙色工件决定何时压装；右侧独立小轴决定用哪个压头。以动作完成时为准：小轴标记处在前半圈（青色刻度）选 A，过半圈（白色刻度）选 B。':'只有一个可选压头；跟踪主盘上的橙色工件，提前启动压装。'
  case 'green':return '白色仪表显示归一化含水量，绿弧为目标区间（严格大于 49%、小于 57%）。'+(both?'两床的净蓄水速率不同；关闭阀门完成时，所选床须在绿区，且含水量不低于另一床。':'关阀动作完成时读数须在绿区。')+'蒸散指水分损失，这个模型把它计入净变化；无需寻找蒸汽。关阀完成即判定并结束本局。'
  case 'wheel':return both?'橙舱和蓝舱各一。预测舱位和橙色检票转闸的相位，选对应入口并完成登乘。':'只认唯一的橙色座舱。等待它抵达登乘位置，执行登乘，直到机器人进入舱内。'
  default:return ''
 }
}
export function readout(e,t){
 const snap=e.sample(t),s=snap.dynamics
 const pct=x=>(100*x).toFixed(1)+'%'
 let text=''
 if(e.id==='green')text='一号床 '+pct(s.u)+(e.level===2?'　·　二号床 '+pct(s.secondary):'')+'　·　目标 49%–57%'
 if(e.id==='train'&&e.level===2)text='道岔相位 '+s.secondary.toFixed(3)+'　·　当前指向'+(s.secondary>.72?'二号台':'一号台')+'（切换刻线 0.72）'
 if(e.id==='rotary'&&e.level===2)text='主盘 '+pct(s.u)+' 圈　·　小轴 '+pct(s.secondary)+' 圈　·　当前对应压头 '+(s.secondary>.5?'B':'A')
 if(e.id==='conveyor'&&e.level===2)text='线路进度：橙带件 '+pct(s.u)+'　·　蓝带件 '+pct(s.secondary)+'　·　当前对应'+(s.secondary>s.u?'远线':'近线')
 if(t===e.clock())text+=(text?'　·　':'')+'本次回放：'+(e.outcome()==='success'?'成功':'未成功')
 return text
}
