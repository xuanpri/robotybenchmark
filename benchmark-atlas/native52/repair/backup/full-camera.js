import views from './full-camera.json'
export function frameFull(rig,site){
 const config=views[site]
 if(!config)return
 const [x,y,z,a,b,c,f]=config,cam=rig.full
 cam.position.set(x,y,z);cam.lookAt(a,b,c);cam.fov=f;cam.updateProjectionMatrix();cam.updateMatrixWorld()
}
