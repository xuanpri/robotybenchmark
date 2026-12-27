import {laboratory,bundle} from '../../tools/browser.mjs'
import fs from 'node:fs'
const src=fs.readFileSync('../scene.js','utf8').replaceAll("from '../","from '../../").replace("from './design'","from '../design'").replace('const x=-2.96,z=1.05','const x=-2.32,z=2.22').replace('robot(fixed,x,z).rotation.y=Math.atan2(-.78-x,-.09-z)',`const body=robot(scene,x,z)
 const eyes=[v(-.75,.95,-.09),v(2.5,1,2.65)].map(dest=>{
 const c=lens(v(x,1.07,z),dest,51);c.aspect=1.6;c.updateProjectionMatrix();return {c,yaw:Math.atan2(dest.x-x,dest.z-z)}})`).replaceAll('{scene,cam,pans}','{scene,cam,pans,eyes,body}').replace('hide=-1','hide=-1,limited=false').replace('i!==hide','hide!==-2&&i!==hide').replace('renderer.render(scene,cam)',`const eye=eyes[+(t>3)];body.visible=!limited;body.rotation.y=eye.yaw;renderer.render(scene,limited?eye.c:cam)`)
fs.writeFileSync('camera.js',src+"\nexport {trial} from '../design'\n")
const js=await bundle('../001_gallery/api/camera.js','O')
const mode=process.argv[2], test=mode==='test'
const keys=test?['N3D1P0','N2D0P1']:mode==='full'?[...Array(8)].map((_,i)=>'N'+(2+(i>>2))+'D'+(i>>1&1)+'P'+(i&1)):[...new Set(JSON.parse(fs.readFileSync('top3.json')).map(k=>k.slice(2)))]
const work=keys.flatMap(k=>Array.from({length:test?1:9},(_,i)=>[k,i]))
async function worker(p){
 await p.addScriptTag({content:js})
 await p.evaluate(()=>{window.draw=O.studio()})
 while(work.length){
 const [key,i]=work.shift(),dir='frames/'+mode+'/'+key+'/'+i
 fs.mkdirSync(dir,{recursive:true})
 const job=await p.evaluate(([k,i])=>O.trial(+k[1],+k[3],i),[key,i])
 fs.writeFileSync(dir+'/job.json',JSON.stringify(job))
 for(const limited of test?[false,true]:[mode==='limited'])for(const t of test?[3,5]:[0,1,2,3,5]){
 const path=dir+'/'+(test?Number(limited)+'-':'')+t+'.png'
 const data=await p.evaluate(([job,t,rev,l])=>{
 const snap=h=>draw(job,t,rev,false,1024,h,l).toDataURL()
 const png=snap(-1)
 if(l&&t===5&&png!==snap(-2))throw Error('leak')
 if(job.index===0&&(!l||t<=3))for(let j=0;j<job.n;j++)if(png===snap(j))throw Error('hidden '+j)
 return png.split(',')[1]
 },[job,t,key[5]==='1',limited])
 fs.writeFileSync(path,Buffer.from(data,'base64'))
 }
 console.log(dir)
 }
}
await Promise.all(Array.from({length:test?1:3},()=>laboratory(worker)))
