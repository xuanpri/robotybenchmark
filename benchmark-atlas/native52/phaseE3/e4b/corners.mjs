import {laboratory} from '../../../tools/browser.mjs'
import fs from 'node:fs'
process.env.CHART='1'
const {code}=await import('./probe-render.mjs')
await laboratory(async page=>{
 const w=JSON.parse(fs.readFileSync('phaseE3/e4b/confirm/base/07/worlds.json')).N3D1P0[3]
 await page.addScriptTag({content:code.replace('globalThis.probe?.(m, rig)','globalThis.probe?.(m, rig, T)')})
 console.log(code.match(/.{0,30}globalThis.probe.{0,70}/)?.[0])
 console.log(await page.evaluate(w=>{
  Trial.init('07')
  globalThis.probe=(m,r,T)=>{
   const c=r.limited;c.updateMatrixWorld(true);r.scene.updateMatrixWorld(true)
   const results=[]
   for(const [x,y] of [[0,0],[512,0],[0,320],[512,320],[256,104]]){
    const ray=new T.Raycaster()
    ray.setFromCamera({x:(x+.5)/256-1,y:1-(y+.5)/160},c)
    results.push([x,y,ray.intersectObjects(r.scene.children,true).filter(o=>o.object.visible).slice(0,2).map(o=>[o.distance.toFixed(2),o.point.toArray().map(v=>v.toFixed(3)),o.object.id,o.object.geometry.type,o.object.material.opacity, new T.Box3().setFromObject(o.object).min.toArray(),new T.Box3().setFromObject(o.object).max.toArray()])])
   }
   globalThis.results=[c.position.toArray(),c.fov,results]
  }
  Trial.capture([w],4,true);return JSON.stringify(globalThis.results)
 },w))
})
