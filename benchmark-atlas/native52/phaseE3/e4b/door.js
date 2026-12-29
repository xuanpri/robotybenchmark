// Fixed to each native hinge in local coordinates. The original opening stroke
// continues to move the complete assembly, including the rear skin.
const skins=[]
if(s===7){
 for(const pivot of r.scene.children.slice()){
  if(!pivot.isGroup || pivot.children.length!==10)continue
  const slats=pivot.children.filter(q=>Math.abs(q.scale.y-2.11)<1e-6 && Math.abs(q.scale.x-.198)<1e-6)
  if(slats.length!==5)continue
  const skin=box(pivot,'steel',slats[2].position.x,1.245,-.035,.975,2.11,.025)
  skin.castShadow=false
  skins.push(skin)
 }
 if(skins.length!==4)throw Error('Native door hinges not found: '+skins.length)
}
