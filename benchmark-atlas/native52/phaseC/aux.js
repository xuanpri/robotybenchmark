// Independent RGB sweeps for coupled motion and height. Each strip has one controlled degree of freedom.
export function chart(n){
 frameFullSync(0);draw('full',false)
 const m=adapt(rig,site,n),s=site,slots=[]
 if(s===16)for(let i=0;i<n;i++)for(const h of [.14,.33,.5,.68,.86])slots.push([i,'u',-.32,.74,106,h])
 if(s===20)for(const d of [-.17,0,.17])slots.push([0,'mean',-.26,.70,96,d])
 if(s===32)for(const h of [.12,.52,.79])slots.push([0,'height',-1.06,-.20,172,h])
 if(s===48)for(let i=0;i<n;i++)slots.push([i,'angle',-.23,.72,95,0])
 if(s===50)for(let i=0;i<n;i++)for(const h of [.23,.95])slots.push([i,'mass',-2.89,2.89,75,h])
 globalThis.shot=(k,start,end)=>{
  const [i,kind,l,r,steps,b]=slots[k],pics=[]
  for(let j=start;j<end;j++){
   const x=l+(r-l)*j/steps
   const a=Array.from({length:n},()=>[0,0,.5]),u=Array(n).fill(.05)
   if(s===16){u.fill(.21);u[i]=x;a[i][2]=b}
   if(s===20){u[0]=x+b;u[1]=x-b;if(n===3)u[2]=x}
   if(s===32){u[0]=x;a.forEach(v=>v[2]=b)}
   if(s===48)a[i][2]=.5+1.8*(.05-x)
   if(s===50){for(let z=0;z<n;z++)u[z]=[-2.3,.1,2.45][z];u[i]=x;a[i][2]=b}
   m.apply({a,n,p:0,frames:[u]},0);pics.push(draw('full'))
  }
  return pics
 }
 return slots
}
