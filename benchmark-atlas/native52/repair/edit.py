from pathlib import Path
def edit(name,pairs):
 x=Path('repair/backup',name).read_text()
 for a,b in pairs:
  assert a in x,a
  x=x.replace(a,b)
 Path(name).write_text(x)
edit('bundle.mjs',[('body,env,ground','body,link,env,ground'),('body,props,stage','body,boom,wrist,props,stage')])
edit('session.js',[("import {adapt}", "import {fitNative} from './fit-native'\nimport {adapt}"),('rig=globalThis.nativeRig','rig=globalThis.nativeRig;fitNative(run,rig,site)')])
edit('variables.js',[
('fn(i,T0[i])','fn(i,T0[[30,44,46].includes(s)&&i<2?1-i:i])'),
('if(s===1){',"""if(s===6){
  // Extend the roller feed to the upstream end of the observed parcel path.
  box(extra,'rubber',-2.82,1.078,.20,4.46,.036,.89)
  for(const z of [-.22,.62]){
   box(extra,'teal',-4.18,1.01,z,1.75,.11,.075)
   for(const x of [-4.92,-3.66])box(extra,'steel',x,.5,z,.08,1,.08)
  }
 }
 if(s===11||s===15){
  const train=s===11,z=train?-.85:-1.04,top=train?.23:.17,len=train?12.2:8.25
  box(extra,'iron',0,top-.032,z,len,.061,train?.88:.65)
  for(const d of [-1,1])box(extra,'steel',0,top-.013,z+d*(train?.42:.31),len,.026,.054)
  for(let x=-len/2+.15;x<len/2;x+=.46)box(extra,'oak',x,(top-.06)/2,z,.13,top-.06,train?1.13:.86)
 }
 if(s===1){"""),
('o.position.y=i===1?.13:.04','o.position.y=.08'),
('1.22*Math.cos(yaw),.035','1.22*Math.cos(yaw),i===2?.075:.035'),
('o.scale.set(1.13,1.1,1.13)','o.scale.set(.98,1.1,.98)'),
('const rr=.102+.063*Math.sqrt(b)','const rr=(.175+.105*Math.sqrt(b))*7.21*.605/5.78'),
('case 23:paint','case 23:o.position.y=.93;paint'),
('const a=-1.39+1.31*cl(.17+u);o.position.fromArray(i<2?flow(i,a):[1.95*a,.74,-.6])','const a=-1.39+1.31*cl(.17+u);o.position.fromArray(i<2?flow(i,a):[1.95*a,.723,-.6])'),
('for(const d of [-1,1])box(extra,\'teal\',-1.84',"""for(const d of [-1,1])box(extra,'teal',-1.84"""),
('case 10:{',"""case 10:{
   if(i<2){
    const belt=box(extra,'rubber',-1.48,.74,-.6+(i?-1:1)*1.252,3.86,.02,.65)
    belt.rotation.y=(i?-1:1)*Math.atan(1.65/1.95)
   }else box(extra,'rubber',-1.84,.713,-.6,2.94,.02,.66)"""),
('const path=branch(i===2?0:i)',"""// The observation ends before the first dye reaches the mixer.
   // Do not carry the native demo's already filled chamber into a different world.
   o.children.slice(10).forEach(a=>a.visible=false)
   const path=branch(i===2?0:i)"""),
('const head=.16+.64*cl(u+.19)','const head=.16+.64*cl(u+.19)'),
])
