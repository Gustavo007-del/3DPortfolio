import * as THREE from 'three'

// The gallery is authored in its own (larger) interior units. Its long axis
// follows the contour west of the ridge, with the oak door facing east.
export const site = {x:-27, z:14, scale:.42, yaw:-Math.PI/2}
const {x,z,scale,yaw}=site
export const halfWidth=27.3*scale, halfDepth=18.2*scale
export const door={x:x+halfWidth,z:z+(5-9.1)*scale}
export const outsideDoor={x:door.x+1.6,z:door.z,yaw:Math.PI/2}
export const nearHouse=(px,pz)=>px>=door.x && px<door.x+2.35 && Math.abs(pz-door.z)<1.15
export function houseBarrier(px,pz,margin=.23){
  const east=px-x, south=pz-z
  if(Math.abs(east)>halfWidth+margin || Math.abs(south)>halfDepth+margin)return false
  // The projecting glass hall is narrower and shorter than the living room.
  return east>=-9.1*scale-margin || south<margin ||
    (east>=-21.1*scale-margin && Math.abs(south-9.1*scale)<=7*scale+margin)
}
export function houseTransform(floor){
  return new THREE.Matrix4().makeTranslation(x,floor+.045,z)
    .multiply(new THREE.Matrix4().makeRotationY(yaw))
    .multiply(new THREE.Matrix4().makeScale(scale,scale,scale))
    .multiply(new THREE.Matrix4().makeTranslation(-9.1,0,10.4))
}
