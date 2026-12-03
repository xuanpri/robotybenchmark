import * as T from 'three'

type Cell=[number,number]
type Patrol={path:Cell[];offset:number;color:string}
type Spec={title:string;subtitle:string;walkable:Cell[];player:Cell[];patrols:Patrol[];airlocks?:Cell[]}

const corridor=(cells:Cell[])=>cells
const row=(z:number,a=1,b=8)=>Array.from({length:b-a+1},(_,i)=>[a+i,z] as Cell)
const col=(x:number,a=0,b=5)=>Array.from({length:b-a+1},(_,i)=>[x,a+i] as Cell)
const unique=(cells:Cell[])=>[...new Map(cells.map(c=>[c.join(','),c])).values()]

const specs:Record<string,Spec>={
  'complex-branching':{
    title:'MORE COMPLEX SCENE · ONE ROBOT',subtitle:'Branch choice + folded patrol through two crossings',
    walkable:unique([...row(3),...row(1,2,7),...col(2,1,3),...col(5,1,3),...col(7,1,3)]),
    player:corridor([[1,3],[2,3],[2,2],[2,1],[3,1],[4,1],[5,1],[5,2],[5,3],[6,3],[7,3],[8,3]]),
    patrols:[{path:[[2,1],[3,1],[4,1],[5,1],[6,1],[7,1],[7,2],[7,3],[6,3],[5,3],[5,2],[5,1],[4,1],[3,1]],offset:1,color:'#ef665d'}],
    airlocks:[[4,1],[5,3]],
  },
  'complex-multistage':{
    title:'MORE COMPLEX SCENE · ONE ROBOT',subtitle:'Long U-patrol + multi-stage evasive route',
    walkable:unique([...row(4),...row(2,1,8),...col(3,2,4),...col(6,2,4),[1,3],[8,3]]),
    player:corridor([[1,4],[2,4],[3,4],[3,3],[3,2],[4,2],[5,2],[6,2],[6,3],[6,4],[7,4],[8,4]]),
    patrols:[{path:[[3,1],[3,2],[3,3],[3,4],[4,4],[5,4],[6,4],[6,3],[6,2],[6,1],[6,2],[6,3],[6,4],[5,4],[4,4],[3,4],[3,3],[3,2]],offset:0,color:'#ef665d'}],
    airlocks:[[3,3],[6,3]],
  },
  'multi-dual':{
    title:'MULTI-PATROL',subtitle:'Two robots with intersecting patrol schedules',
    walkable:unique([...row(3),...col(4),...col(6),...row(1,4,6)]),
    player:corridor([[1,3],[2,3],[3,3],[4,3],[5,3],[6,3],[7,3],[8,3]]),
    patrols:[
      {path:[[4,0],[4,1],[4,2],[4,3],[4,4],[4,5],[4,4],[4,3],[4,2],[4,1]],offset:0,color:'#ef665d'},
      {path:[[6,5],[6,4],[6,3],[6,2],[6,1],[6,0],[6,1],[6,2],[6,3],[6,4]],offset:2,color:'#8a63d2'},
    ],airlocks:[[4,3],[6,3]],
  },
  'multi-four':{
    title:'MULTI-PATROL',subtitle:'Four robots, coupled crossing windows',
    walkable:unique([...row(3),...col(3),...col(5),...col(7),...row(1,3,7)]),
    player:corridor([[1,3],[2,3],[3,3],[4,3],[5,3],[6,3],[7,3],[8,3]]),
    patrols:[
      {path:[[3,0],[3,1],[3,2],[3,3],[3,4],[3,5],[3,4],[3,3],[3,2],[3,1]],offset:0,color:'#ef665d'},
      {path:[[5,5],[5,4],[5,3],[5,2],[5,1],[5,0],[5,1],[5,2],[5,3],[5,4]],offset:3,color:'#8a63d2'},
      {path:[[7,0],[7,1],[7,2],[7,3],[7,4],[7,5],[7,4],[7,3],[7,2],[7,1]],offset:6,color:'#f09045'},
      {path:[[3,1],[4,1],[5,1],[6,1],[7,1],[6,1],[5,1],[4,1]],offset:1,color:'#2da58d'},
    ],airlocks:[[3,3],[5,3],[7,3]],
  },
}

const key=([x,z]:Cell)=>`${x},${z}`
const heading=(a:Cell,b:Cell)=>Math.abs(b[0]-a[0])>Math.abs(b[1]-a[1])?(b[0]>a[0]?'E':'W'):(b[1]>a[1]?'S':'N')

export function setup(name:string){
  const spec=specs[name];if(!spec)throw Error(`Unknown scene ${name}`)
  document.body.style.cssText='margin:0;background:#eef2f5'
  const output=document.createElement('canvas');output.width=960;output.height=600;document.body.append(output)
  const ctx=output.getContext('2d')!,renderer=new T.WebGLRenderer({antialias:true,preserveDrawingBuffer:true,alpha:true})
  renderer.setSize(960,500);renderer.setPixelRatio(1);renderer.setClearColor('#eef2f5',1)
  const scene=new T.Scene(),camera=new T.OrthographicCamera(-6.2,6.2,3.5,-3.5,.1,100)
  camera.position.set(4.5,20,2.5);camera.up.set(0,0,-1);camera.lookAt(4.5,0,2.5)
  const mesh=(color:string,w=.92,h=.1,d=.92,opacity=1)=>new T.Mesh(new T.BoxGeometry(w,h,d),new T.MeshBasicMaterial({color,transparent:opacity<1,opacity}))
  const open=new Set(spec.walkable.map(key))
  for(let z=0;z<6;z++)for(let x=0;x<10;x++){
    const pass=open.has(`${x},${z}`),m=mesh(pass?'#d8e0e6':'#83909c',.94,pass?.08:.32,.94)
    m.position.set(x,pass?-.1:.02,z);scene.add(m)
  }
  for(const c of spec.player){const m=mesh('#6fcbe0',.34,.035,.34,.28);m.position.set(c[0],.02,c[1]);scene.add(m)}
  for(const p of spec.patrols)for(const c of p.path){const m=mesh(p.color,.22,.025,.22,.18);m.position.set(c[0],.025,c[1]);scene.add(m)}
  for(const c of spec.airlocks??[]){const m=mesh('#e1b94d',.12,.23,.92);m.position.set(c[0]-.5,.16,c[1]);scene.add(m)}
  const goalCell=spec.player.at(-1)!;const goal=mesh('#1bb78b',.72,.08,.72);goal.position.set(goalCell[0],.02,goalCell[1]);scene.add(goal)
  const player=mesh('#1d9bd1',.48,.46,.48);scene.add(player)
  const robots=spec.patrols.map(p=>{const m=mesh(p.color,.62,.48,.62);scene.add(m);return m})
  const dynamic=new T.Group();scene.add(dynamic)
  const frames=36
  function paint(t:number){
    const pi=Math.min(spec.player.length-1,Math.floor(t/3));const pc=spec.player[pi];player.position.set(pc[0],.3,pc[1])
    for(const c of [...dynamic.children]){
      dynamic.remove(c)
      c.traverse(o=>{const m=o as T.Mesh;if(m.geometry)m.geometry.dispose();const materials=Array.isArray(m.material)?m.material:[m.material];for(const material of materials)material?.dispose()})
    }
    spec.patrols.forEach((p,j)=>{
      const i=(t+p.offset)%p.path.length,a=p.path[i],b=p.path[(i+1)%p.path.length],h=heading(a,b)
      robots[j].position.set(a[0],.3,a[1])
      const delta:{[k:string]:Cell}={N:[0,-1],S:[0,1],E:[1,0],W:[-1,0]}
      for(let n=1;n<=2;n++){const v=delta[h],c:[number,number]=[a[0]+v[0]*n,a[1]+v[1]*n];if(!open.has(key(c)))break;const q=mesh(p.color,.78,.025,.78,.22);q.position.set(c[0],.035,c[1]);dynamic.add(q)}
      const dir=new T.Vector3(h==='E'?1:h==='W'?-1:0,0,h==='S'?1:h==='N'?-1:0)
      const arrow=new T.ArrowHelper(dir,new T.Vector3(a[0],.64,a[1]),.58,0xffffff,.2,.14);dynamic.add(arrow)
    })
    renderer.render(scene,camera)
    ctx.fillStyle='#eef2f5';ctx.fillRect(0,0,960,600);ctx.drawImage(renderer.domElement,0,68)
    ctx.fillStyle='#1f2933';ctx.textAlign='left';ctx.font='600 25px sans-serif';ctx.fillText(spec.title,28,34)
    ctx.fillStyle='#52606d';ctx.font='18px sans-serif';ctx.fillText(spec.subtitle,28,59)
    ctx.fillStyle='#1f2933';ctx.textAlign='right';ctx.font='600 18px monospace';ctx.fillText(`TICK ${String(t).padStart(2,'0')}`,928,38)
    ctx.textAlign='left';ctx.fillStyle='#52606d';ctx.font='16px sans-serif';ctx.fillText('Blue: agent route   Colored traces: patrol routes   Translucent cells: current vision',28,582)
    return output.toDataURL('image/png').split(',')[1]
  }
  return {count:frames,paint}
}
