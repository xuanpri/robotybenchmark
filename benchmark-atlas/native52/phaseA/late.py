from editlib import *
sub('const materials=fruit.map(local)',"""const materials=fruit.map(local)
   // Trellis extensions support fruit above the neighbouring foliage.
   for(const a of fruit)bar(extra,'leaf',[o.position.x+a.position.x,1,o.position.z],[o.position.x+a.position.x,1.68,o.position.z],.026)""")
sub('cl(.35+.75*u)','cl(.42+.89*u)')
sub('a.scale.setScalar(.132+.181*v);a.position.y=.80-.09*v','a.scale.setScalar(.19+.066*v);a.position.y=1.39-.09*v')
view(30,.1,5.4,5.7,0,1.35,-.76,34)
sub('const which=[0,2,7]',"""// Cantilever the hanging cars outboard of the rim on through-axles.
  for(const a of cabins){
   a.position.z=.89
   const pin=cyl(extra,'steel',0,0,0,.051,1.24);pin.rotation.x=pi/2
   tracks.push((w,j)=>{const t=2*pi*w.frames[j][0]-pi/2
    pin.position.copy(a.position).applyAxisAngle(new T.Vector3(0,0,1),t).add(wheel.position);pin.position.z=wheel.position.z+.34})
  }
  const which=[0,2,7]""")
view(31,.6,4.44,11.6,.48,3.25,-.4,35)
sub('33:-1.55','33:-2.12')
sub('case 33:o.rotation.z=.78*Math.sin(3.2*u)','case 33:o.rotation.z=.53*Math.sin(3.2*u)')
view(33,0,4.55,8.7,0,1.27,-1.16,32)
sub('else plate.rotation.y=.25+b+(p&&t===1?1:0)',"""else {
     plate.scale.set(1.09,1.28,2.65)
     plate.rotation.y=.25+b+(p&&t===1?1:0)
     plate.position.z=zOfPlate(i)
     if(!i){o.children[0].scale.setScalar(.235);o.children[0].position.y=.25}
    }""")
sub('  eachMake(i=>{\n   let plate',"""  const zOfPlate=i=>path[i+1][2]+(i===1?-.34:.34)
  eachMake(i=>{
   let plate""")
view(34,-.28,7.21,2.64,-.6,1.05,-1.05,27)
sub('const path=(i===2?.012:.203)+(.28+u)*(i===2?.157:.228)',"""const path=(i===2?.01:.175)+(.21+u)*.216
    o.scale.set(1.32,1.10,1.32)""")
view(35,-2.51,7.75,-2.88,-2.4,.1,-1.82,31)
sub('case 37:o.position.y=.26+.46*maturity','case 37:o.position.y=.36+.88*u')
sub('const fruits=s===26',"""if(s===37){
   for(const a of r.env.fixtures[0+Math.min(i,1)]){
    if(i===2)break
    if(a.position.y===.38&&a.isMesh){allow(a);a.scale.y=1.3;a.position.y*=1.3}
   }
  }
  const fruits=s===26""")
view(37,0,2.7,6.05,0,.63,-.73,34)
sub('paint.color.setHSL(.53,.68-.52*maturity,.18+.73*maturity)','paint.color.setHSL(.56-.13*u,.78-.82*u,.27+.95*u)')
view(39,0,2.05,6.82,0,1.05,-.24,34)
sub('o.position.set(.82,.2,-1.18)','o.position.set(.82,.2,-1.18)')
sub('const a=.28+cl(.43+u*.65)','const a=.29+cl(.43+u*.65)')
view(41,0,10.25,2.51,0,1,-.56,45)
sub('case 42:o.position.z=(i===2?-.36:-1.69)+1.88*u;o.scale.y=.92+.45*u','case 42:o.position.z=(i===2?.82:-.83)+1.15*u;o.scale.y=1.35+.52*u')
view(42,.11,8.93,2.53,0,.91,-.56,36)
view(44,0,9.5,-.83,0,.9,-.82,33)
sub('h[1].scale.set(2.48,1.16,1)','h[1].scale.set(3.17,1.28,1);h[1].position.z=.105')
view(45,0,2.4,5.3,0,1.1,-.24,32)
view(46,1.2,8.71,-.65,.21,.75,-.72,33)
sub('const front=7+6*cl(.28+.94*u)','const front=7+6*cl(.34+1.01*u)')
sub('case 47:o.rotation.z=.45*u','case 47:o.rotation.z=.29*u')
view(47,.2,6.6,4.47,0,1.42,-1,31)
sub('.11+1.04*maturity','.37+1.38*u')
sub('h[0].scale.x=h[0].scale.z=1.54','h[0].scale.x=h[0].scale.z=1.77')
sub('const q=.12+.35*(u+2.89)/5.78','const q=.065+.48*(u+2.89)/5.78')
sub('1.25*maturity-.54*j-.113','1.61*u-.48*j+.025')
view(51,0,7.9,2,0,.81,-.6,32)
save()
