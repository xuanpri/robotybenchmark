from editlib import *
sub('s===33||s===34||s===51','s===33||s===34')
a=s.index('   if(s===51&&');b=s.index('  })',a);s=s[:a]+s[b:]
sub('1.72*u-.455*j-.154','1.9*u-.455*j-.113')
sub('h[0].position.z=1.26','h[0].position.z=1.171')
view(51,0,7.81,.3,0,.81,-.8,31)
sub('(i===1?-.27:.26)','(i===1?-.27:i===0?.416:.26)')
sub('1.06,1.54,3.32','1.06,1.54,4.57')
sub('if(near(x,-3.05)&&y>.5)k.scale.x*=.52','if(near(x,-2.78))k.position.x-=.77')
sub('o.scale.y=1.35+.52*u','o.scale.y=1.35+.52*u;o.scale.x=.95+.48*u;o.scale.z=.91+.42*u')
sub('if(s===37){\n   for(const a of r.env.fixtures[0+Math.min(i,1)]){\n    if(i===2)break','if(s===37&&i<2){\n   for(const a of r.env.fixtures[i]){')
sub('a.scale.y=1.22;a.position.y*=1.22','a.scale.y=1.09;a.position.y=.545')
sub('a.scale.x=.32','a.scale.x=.24')
sub('if(a.position.y===.39&&a.isMesh){allow(a);a.scale.x=.24}',"""if(a.position.y===.39&&a.isMesh){allow(a);a.scale.x=.24;a.scale.y=1.09;a.position.y=.545}
    else if(a.position.y===.43&&a.isMesh){allow(a);a.scale.y=.92;a.scale.x=1.56;a.position.y=.61}
    else if(a.position.y===.77&&a.isMesh){allow(a);a.position.y=1.085;a.scale.y=.03}
    else if(a.position.y===.76&&a.isMesh){allow(a);a.position.y=1.09}""")
save()
