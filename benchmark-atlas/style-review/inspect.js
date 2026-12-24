import {check} from '../batches/places-v6/optics'
import {studio} from './warehouse'
import {device,frame} from '../batches/places-v6/scene'
import {oracle,replay} from '../batches/places-v6/runner'
export function inspect(id){
 const result=check(id,studio),e=replay(id,0,oracle(id,0).plan),renderer=device(),r=studio(id,renderer)
 try{r.sync(frame(e,0));return {result,cover:r.render('full').toDataURL('image/webp',.90).split(',')[1]}}
 finally{r.dispose();renderer.dispose()}
}
