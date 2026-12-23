import {SceneManager} from '../../temporal-gate/src/rendering/scene-manager'
import {gateLab,gpu} from './gate-camera'
export function compare(frame){
 const native=new SceneManager(document.querySelector('main')),r=gpu(960,540),inspection=gateLab(r)
 const snap={...frame.view,...frame.gate}
 const screens={nativeRoom:native.captureFixed(snap),nativePanorama:native.capturePanorama(snap)}
 inspection.set(frame.gate.openRatio,false,snap.gateProgress)
 for(const mode of ['limited','full']){
  inspection.draw(mode);screens['inspection-'+mode]=r.domElement.toDataURL()
 }
 inspection.set(frame.gate.openRatio,true,snap.gateProgress)
 inspection.draw('limited');screens.inspectionClosed=r.domElement.toDataURL()
 r.dispose();return screens
}
