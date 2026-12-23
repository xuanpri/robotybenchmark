export function targetNames(id,level){
 const names={
  oven:['左烤盘面包','右烤盘面包'],conveyor:['橙带包裹','蓝带包裹'],train:['列车车身','道岔指示杆'],
  dock:['浮桥桥面'],rotary:['标记工件','第二主轴标记'],green:['一号表针','二号表针'],
  wheel:['橙色座舱','蓝色座舱','检票转闸'],clean:['第一台清洁机','第二台清洁机'],
  fire:['燃烧区域','出口 A 烟雾','出口 B 烟雾'],ball:['橙球','蓝球']
 }
 return level===1&&id!=='fire'?names[id].slice(0,1):names[id]
}
