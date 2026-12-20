import * as THREE from 'three'

// The gallery is authored in its own (larger) interior units. Its long axis
// follows the contour west of the ridge, with the oak door facing east.
export const site = {x:-27, z:14, scale:.42, yaw:-Math.PI/2}
const {x,z,scale,yaw}=site
export const halfWidth=27.3*scale, halfDepth=18.2*scale
// Shared by Blender, the terrain, grass, map and character controller.
// The new approach sweeps between the pines on the eastern overlook.
export const portal = {
  x:37.5, y:19.85, z:-8.5, run:21.5, grade:.124, width:1.88,
  radius:1.52, spring:6.28, crown:2.15
}
// [distance back from the sill, lateral offset]. The same cubic segments are
// sampled for the web model, Blender scene, map, grass and walking controller.
const bends=[[1.65,0],[10.85,-6.58],[17.65,-2.52],[portal.run,-4.5]]
function ease(a,b,d){
  const t=Math.min(1,Math.max(0,(d-a)/(b-a)))
  return t*t*(3-2*t)
}
export function pathX(z){
  const d=z-portal.z
  let x=portal.x
  for(let i=1;i<bends.length;i++){
    const [a,u]=bends[i-1], [b,v]=bends[i]
    x+=(v-u)*ease(a,b,d)
  }
  return x
}
export function trailHeading(x,z,running){
  const lead=running ? 1.2 : .72
  return Math.atan2(x-pathX(z-lead),lead)
}
export const pathShader=bends.slice(1).map(([b,v],i)=>{
  const [a,u]=bends[i]
  return '('+(v-u).toFixed(4)+')*smoothstep('+a.toFixed(4)+','+b.toFixed(4)+',trail.y)'
}).join('+')
export const ridge={x:pathX(portal.z+portal.run),z:portal.z+portal.run,yaw:-.44}
export function pathY(z){
  const d=z-portal.z
  return portal.y+portal.grade*Math.max(0,d-.6)-.42*ease(1,8,d)+.42*ease(10,19,d)
}
export const nearPortal=(x,z)=>Math.abs(x-portal.x)<1.85 && Math.abs(z-portal.z)<2.9
export const onTrail=(x,z,tolerance=0)=>z>portal.z-.38 && z<ridge.z+.51 &&
  Math.abs(x-pathX(z))<portal.width/2+tolerance
export function portalBarrier(px,pz,margin=.23){
  const x=Math.abs(px-portal.x), z=pz-portal.z
  if(x>3.13+margin || Math.abs(z)>1.32+margin)return false
  return (x>=portal.radius-.09-margin && x<2.61+margin && Math.abs(z)<.82+margin) ||
    Math.hypot(x-2.25,z-.13)<.96+margin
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
