// Pass the game's Three.js namespace. All matrices are relative to the astronaut root.
// Run after poseUserAstronaut. This helper never modifies the astronaut or its renderer.
export function socketMatrix(T, marker) {
  return new T.Matrix4().compose(new T.Vector3().fromArray(marker.position),
    new T.Quaternion().fromArray(marker.quaternion).normalize(), new T.Vector3(1,1,1))
}
export function place(T, object, marker, target) {
  const matrix = target.clone().multiply(socketMatrix(T,marker).invert())
  matrix.decompose(object.position,object.quaternion,object.scale)
  object.updateMatrix()
}
// The v096 CPU skinner applies a final vertical sole adjustment to mesh positions.
// Recover it from one weighted vertex, so equipment follows stance transitions.
export function soleLift(T,rig) {
  const p=rig.parts[0], v=new T.Vector3().fromArray(p.rest), t=new T.Vector3()
  let y=0
  for(let k=0;k<4;k++) y+=p.weights[k]*t.copy(v).applyMatrix4(rig.skin[p.joints[k]]).y
  return p.mesh.geometry.attributes.position.getY(0)-y
}
export function bodySocket(T,rig,slot) {
  const i={handA:27,handB:51,pack:19}[slot]
  if(i===undefined) throw new Error('Unknown slot')
  const base=rig.correction.clone().multiply(rig.restGlobal[i])
  const pose=rig.correction.clone().multiply(rig.global[i])
  const delta=pose.multiply(base.clone().invert())
  const target=new T.Matrix4()
  if(slot==='pack') target.makeRotationY(Math.PI).setPosition(0,1.27,-.31)
  else {
    const wrist=new T.Vector3().setFromMatrixPosition(base)
    target.makeRotationX(Math.PI/2).setPosition(wrist.x+(i === 27 ? .045 : -.045),wrist.y-.066,wrist.z+.018)
  }
  return new T.Matrix4().makeTranslation(0,soleLift(T,rig),0).multiply(delta).multiply(target)
}
