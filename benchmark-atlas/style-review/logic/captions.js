import {catalog} from '../../src/tasks'
const tasks={
 oven:['到备餐台','抽出烤盘'],conveyor:['走到分拣台','拨动分流杆'],train:['移至站台岔口','登车'],
 dock:['走到引桥','踏上浮桥'],rotary:['转向压装台','启动压头'],green:['移至阀箱','转动截止阀'],
 wheel:['走到检票处','进入座舱'],clean:['到推车后方','推车通过'],fire:['转入岔口','沿所选路线撤离'],ball:['走向接杯滑轨','移动接收杯']
}
export function legacyCaption(id,a){
 if(a==='wait')return '等待 1 秒'
 if(a==='prepare')return tasks[id][0]
 if(a.startsWith('route'))return '选定 · '+catalog.find(c=>c.id===id).actions[+a.at(-1)]
 return tasks[id][1]
}
