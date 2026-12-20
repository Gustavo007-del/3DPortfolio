import * as THREE from 'three'

// The gallery is authored in its own (larger) interior units. Its long axis
// follows the contour west of the ridge, with the oak door facing east.
export const site = {x:-27, z:14, scale:.42, yaw:-Math.PI/2}
const {x,z,scale,yaw}=site
export const halfWidth=27.3*scale, halfDepth=18.2*scale
// Shared by Blender, the terrain, grass, map and character controller.
// The portal faces +Z. The path climbs gently back towards the start.
export const portal = {
  x:0, y:19.97, z:-1.25, run:7, grade:.095, width:1.69,
  radius:1.02, spring:1.85, swing:132
}
export const ridge={x:portal.x,z:portal.z+portal.run,yaw:-.33}
export const pathY=z=>portal.y+portal.grade*Math.max(0,z-portal.z)
export const nearPortal=(x,z)=>Math.abs(x-portal.x)<1.55 && Math.abs(z-portal.z)<2.65
const angle=portal.swing*Math.PI/180
const side=-Math.cos(angle), front=Math.sin(angle)
export function portalBarrier(px,pz,margin=.23){
  const x=Math.abs(px-portal.x), z=pz-portal.z
  if(x>2.3+margin || Math.abs(z)>1.4+margin)return false
  if(Math.abs(x-portal.radius-.15)<.24+margin && Math.abs(z)<.29+margin)return true
  const offset=x-portal.radius
  const t=Math.min(portal.radius,Math.max(0,offset*side+(z-.12)*front))
  return Math.hypot(offset-side*t,z-.12-front*t)<margin+.08
}
// Test the swept segment so a sprint or a dropped frame cannot skip entry.
export function crossesPortal(x0,z0,x1,z1){
  const a=z0-portal.z, b=z1-portal.z
  if(a===b || a*b>0)return false
  return Math.abs(x0+(x1-x0)*a/(a-b)-portal.x)<portal.radius
}
export function houseTransform(floor){
  return new THREE.Matrix4().makeTranslation(x,floor+.045,z)
    .multiply(new THREE.Matrix4().makeRotationY(yaw))
    .multiply(new THREE.Matrix4().makeScale(scale,scale,scale))
    .multiply(new THREE.Matrix4().makeTranslation(-9.1,0,10.4))
}
