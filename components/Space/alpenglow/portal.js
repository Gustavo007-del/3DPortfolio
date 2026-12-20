import * as THREE from 'three'
import {GLTFLoader} from 'three/addons/loaders/GLTFLoader.js'
import {MeshoptDecoder} from 'three/addons/libs/meshopt_decoder.module.js'
import {createPortalFx} from './portalFx.js'
import {asset,houseMatrix,clamp,mix,smooth} from './world.js'
import {portal,ridge,site,onTrail,nearPortal,crossesPortal} from './site.js'
import mounts from '../../../public/models/house-gallery/mounts.json' with {type:'json'}

// The portal looks into the same room as the first stop on the gallery rail.
export const arrival = {
  position:new THREE.Vector3(5,2.35,-34.3),
  target:new THREE.Vector3(.25,2.45,-28.6)
}
const {x,y,z,radius,spring,crown}=portal
const firstDisplay=mounts[mounts.length-1].position
const height=spring+crown
const focus=new THREE.Vector3(x,y+1.61,z)
const inside=arrival.position.clone().applyMatrix4(houseMatrix)
const threshold=new THREE.Vector3(5,2.1,-37.19).applyMatrix4(houseMatrix)
const inward=new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(0,1,0),site.yaw+Math.PI)

async function surface(url,color=false){
  const tex=await new THREE.TextureLoader().loadAsync(url)
  tex.wrapS=tex.wrapT=THREE.RepeatWrapping
  tex.anisotropy=4
  tex.flipY=false
  if(color)tex.colorSpace=THREE.SRGBColorSpace
  return tex
}

export async function buildPortal(parent,{bunny,seeds}){
  const [{scene:arch},stone,grain,basalt]=await Promise.all([
    new GLTFLoader().setMeshoptDecoder(MeshoptDecoder).loadAsync(asset('/models/portal.glb')),
    surface('/textures/hall/concrete_floor-Diffuse.webp',true),
    surface('/textures/hall/concrete_floor-nor_gl.webp'),
    surface(asset('/textures/rocky_terrain.jpg'),true)
  ])
  arch.name='Ridge portal'
  arch.position.set(x,y,z)
  parent.add(arch)
  const target=new THREE.WebGLRenderTarget(896,560,{depthBuffer:true})
  const uniforms=createPortalFx(arch,target.texture,seeds)
  arch.traverse(part=>{
    if(!part.isMesh || !part.material.isMeshStandardMaterial)return
    const m=part.material
    part.castShadow=part.receiveShadow=true
    if(m.name==='Flagstones'||m.name==='Basalt'){
      m.map=m.name==='Flagstones'?stone:basalt
      m.normalMap=grain
      m.normalScale.setScalar(.91)
      if(m.name==='Flagstones')m.color.setRGB(.82,1.1,1.69)
      else m.color.setRGB(.41,.285,.32)
      // Bake the light falloff into the surface shading, avoiding shadow
      // maps or real-time point lights for the flames.
      m.onBeforeCompile=shader=>{
        shader.uniforms.rabbitPos=bunny
        shader.uniforms.sill={value:new THREE.Vector3(x,y,z)}
        shader.uniforms.fireTime=uniforms.clock
        shader.vertexShader='varying vec3 surfacePoint;\n'+shader.vertexShader.replace(
          '#include <project_vertex>', '#include <project_vertex>\nsurfacePoint=(modelMatrix*vec4(transformed,1.)).xyz;')
        shader.fragmentShader='uniform float fireTime; uniform vec3 rabbitPos,sill; varying vec3 surfacePoint;\n'+shader.fragmentShader.replace(
          '#include <opaque_fragment>',`
          vec3 delta=(surfacePoint-rabbitPos)*vec3(1.25,1.4,1.);
          float shade=1.-.72*exp(-dot(delta,delta)*9.);
          vec3 q=surfacePoint-sill;
          float light=exp(-abs(q.z)*.83-abs(q.x)*.58-abs(q.y)*.32);
          float coal=exp(-length(vec3(abs(q.x)-2.,q.y*.59,q.z-.94))*1.54);
          float flicker=.9+.1*sin(5.3*fireTime+q.x*4.2+q.y);
          outgoingLight=(outgoingLight+vec3(1.,.29,.042)*(.69*light+coal*1.2)*flicker)*shade;
          #include <opaque_fragment>`)
      }
    }else if(m.name==='Antique brass'){
      m.emissive.setHex(0x552407)
    }
  })
  let captured=false
  function capture(renderer,world,house){
    if(captured || !house)return
    const preview=new THREE.PerspectiveCamera(44,1.6,.035,80)
    preview.position.copy(inside)
    preview.lookAt(new THREE.Vector3(...firstDisplay).applyMatrix4(houseMatrix))
    const old=renderer.getRenderTarget(), visible=house.visible
    // Draw the real interior once at load. No second scene loop or video is needed.
    parent.visible=false
    house.visible=true
    try{
      renderer.setRenderTarget(target)
      renderer.render(world,preview)
      captured=true
    }finally{
      renderer.setRenderTarget(old)
      parent.visible=true
      house.visible=visible
    }
  }
  return {arch,uniforms,capture,dispose:()=>target.dispose()}
}

export function guidePortal({model,root,camera,rabbit,controls,enter,veil,signal}){
  const $=id=>root.getElementById(id)
  const app=$('app'), intro=$('ridge-intro'), marker=$('portal-label'), shortcut=$('gallery-button')
  const prompt=$('enter-gallery'), walk=$('walk')
  const tip=new THREE.Vector3(x,y+height+1.78,z)
  const point=new THREE.Vector3()
  const from=new THREE.Vector3(), startRot=new THREE.Quaternion(), endRot=new THREE.Quaternion()
  const p=rabbit.root.position, prior=p.clone()
  const startLook=new THREE.Matrix4()
  const reduced=window.matchMedia('(prefers-reduced-motion: reduce)')
  const {uniforms,arch}=model
  let opening=true, crossing=null, clock=0, lastMarker=''
  function welcome(show){
    opening=show
    intro.inert=!show
    app.classList.toggle('opening',show)
  }
  function clear(){
    controls.rooted=false
    controls.stop()
    crossing=null
    app.inert=false
    root.host.classList.remove('crossing')
    veil.style.opacity='0'
    uniforms.travel.value=0
    prior.copy(p)
  }
  signal.addEventListener('abort',clear,{once:true})
  controls.onReset=()=>{clear();welcome(true)}
  welcome(true)
  function begin(through){
    if(crossing || controls.ride || root.host.hidden)return
    controls.stop()
    controls.rooted=true
    app.inert=true
    root.host.classList.add('crossing')
    welcome(false)
    const side=camera.position.z>=z?1:-1
    from.copy(camera.position)
    startRot.copy(camera.quaternion)
    endRot.setFromRotationMatrix(startLook.lookAt(point.copy(focus).setZ(z+side),focus,camera.up))
    const skip=reduced.matches || !through
    crossing={elapsed:0,side,skip,duration:skip ? .22 : 1.15,fov:camera.fov,sent:false}
  }
  function follow(){
    if(crossing || controls.ride || root.host.hidden)return
    const run=p.z-z
    if(reduced.matches || run<=0 || run>portal.run+1.4 || (!onTrail(p.x,p.z,.66) && !nearPortal(p.x,p.z))){
      begin(false)
      return
    }
    controls.stop()
    controls.following=true
    welcome(false)
  }
  walk.onclick=marker.onclick=shortcut.onclick=prompt.onclick=follow
  // Allow tapping the opening itself. A drag still belongs to the orbit control.
  const view=$('view'), ray=new THREE.Raycaster()
  const openingPlane=new THREE.Plane(new THREE.Vector3(0,0,1),-z)
  let down
  view.addEventListener('pointerdown',e=>{down=e},{signal})
  view.addEventListener('pointerup',e=>{
    if(!down || e.pointerId!==down.pointerId || e.button!==0 || Math.hypot(e.clientX-down.clientX,e.clientY-down.clientY)>6)return
    if(Math.hypot(p.x-x,p.z-z)>portal.run+5)return
    ray.setFromCamera({x:2*e.clientX/innerWidth-1,y:1-2*e.clientY/innerHeight},camera)
    if(ray.ray.intersectPlane(openingPlane,point) && point.y>y &&
      Math.hypot(point.x-x,Math.max(0,point.y-y-spring)*radius/crown)<radius)follow()
  },{signal})
  function approach(dt,time){
    const trip=crossing
    if(trip.sent)return
    trip.elapsed+=dt
    const t=clamp(trip.elapsed/trip.duration)
    if(!trip.skip){
      const a=t*(.34+t*(1.29-.63*t))
      const turn=smooth(0,.86,t)
      camera.position.lerpVectors(from,focus,a)
      camera.position.z+=trip.side*.09*a
      camera.position.y+=Math.sin(t*Math.PI)*.12
      camera.position.x+=trip.side*Math.sin(t*Math.PI)*.17
      camera.quaternion.slerpQuaternions(startRot,endRot,turn)
      camera.fov=mix(trip.fov,62,a)
      camera.updateProjectionMatrix()
      camera.updateMatrixWorld()
      rabbit.update(dt,time,3.7,0)
      p.z-=trip.side*dt*2.1
      if(Math.abs(p.z-z)>.43)rabbit.root.visible=false
      uniforms.travel.value=smooth(.21,.99,t)
    }
    veil.style.opacity=String(smooth(trip.skip?0:.72,1,t))
    if(t===1){
      trip.sent=true
      trip.elapsed=0
      enter()
    }
  }
  function arrive(dt){
    if(!crossing)return
    crossing.elapsed+=dt
    const t=clamp(crossing.elapsed/(crossing.skip ? .24 : 1.13))
    if(!crossing.skip){
      // Continue the same forward motion from the interior side of the sill.
      const remaining=(1-t)**3
      camera.position.addScaledVector(point.subVectors(threshold,inside),remaining)
      camera.quaternion.slerp(inward,remaining*.54)
      camera.updateMatrixWorld()
    }
    veil.style.opacity=String(1-smooth(.025,.83,t))
    if(t>=1)clear()
  }
  function restore(){
    clear()
    controls.place(ridge,true)
    prior.copy(p)
    welcome(false)
  }
  function update(dt,time){
    if(!reduced.matches)clock+=dt
    uniforms.clock.value=clock
    if(crossing){approach(dt,time);return}
    controls.update(dt,time)
    const riding=!!controls.ride
    if(!riding && crossesPortal(prior.x,prior.z,p.x,p.z)){
      begin(true)
      return
    }
    prior.copy(p)
    const distance=Math.hypot(p.x-x,p.z-z)
    uniforms.reveal.value=1-smooth(.9,5.7,distance)
    arch.visible=distance<170
    const near=nearPortal(p.x,p.z) && !riding
    if(shortcut.disabled!==riding)shortcut.disabled=riding
    if(prompt.hidden===near)prompt.hidden=!near
    if(opening && (Math.hypot(p.x-ridge.x,p.z-ridge.z)>.23 || Math.cos(controls.yaw)<.974 || controls.following))welcome(false)
    uniforms.shift.value=clamp((camera.position.x-x)*.019,-.13,.1)
    point.copy(tip).project(camera)
    const headroom=(1-point.y)*innerHeight/2
    const show=!near && !riding && distance<portal.run+5 && Math.abs(point.x)<.72 && headroom>63 && point.y>-.48 && Math.abs(point.z)<1
    if(marker.hidden===show)marker.hidden=!show
    if(show){
      const css='translate3d('+Math.round((1+point.x)*innerWidth/2)+'px,'+Math.round((1-point.y)*innerHeight/2)+'px,0) translate(-50%,-100%)'
      if(lastMarker!==css){marker.style.transform=css;lastMarker=css}
    }
  }
  return {update,restore,arrive,follow,get busy(){return !!crossing}}
}

