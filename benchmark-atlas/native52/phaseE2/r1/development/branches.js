 if(s===44||s===46)each(([o],i)=>{
  const blocks=o.children,dom=s===46,idx=dom?13:5
  const last=blocks[idx],prev=blocks[idx-1]
  add(last)
  update((u,p,t)=>{
   const phase=dom?7+6*cl(.34+1.01*u[i]):6*(.5+.48*Math.tanh(1.86*u[i]))
   const slope=dom?-1.35:-1.43
   // Let the normal propagation reach the old intercept naturally. A
   // bypass trips the end piece before its immediate neighbour tips.
   const old=dom?10:3
   blocks[old].rotation.z=slope*cl(phase-old)
   last.rotation.z=slope*cl(phase-idx+(p&&t>=2?1:0))
   measure[i]=[prev.rotation.z,last.rotation.z,phase]
  })
 })
 if(s===34){
  const ball=T0[0]
  const bed=group(extra,-.72,1.145,-.11)
  const ramp=box(bed,'rubber',0,0,0,1.76,.072,.75)
  ramp.rotation.y=-.42;ramp.rotation.z=-.10
  for(const d of [-1,1])bar(bed,'steel',[d*.54,-1.11,d*.23],[d*.54,-d*.06,d*.23],.055)
  add(ball)
  update((u,p,t)=>{
   if(p&&t>0&&t<=3){
    const q=u[0]
    if(t===1)ball.position.set(-1.66+.76*q,1.325,-.69+.71*q)
    else ball.position.set(-1.40+2.65*q,1.30-.25*q,-.44+1.21*q)
   }
   measure[0]=ball.position.toArray()
  })
 }
