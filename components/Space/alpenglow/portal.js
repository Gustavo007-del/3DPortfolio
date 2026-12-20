import * as THREE from 'three'
import {GLTFLoader} from 'three/addons/loaders/GLTFLoader.js'
import {asset,houseMatrix,random,clamp,mix,smooth} from './world.js'
import {portal,ridge,site,nearPortal,crossesPortal} from './site.js'
import mounts from '../../../public/models/house-gallery/mounts.json' with {type:'json'}

// The portal looks into the same room as the first stop on the gallery rail.
export const arrival = {
  position:new THREE.Vector3(5,2.35,-34.3),
  target:new THREE.Vector3(.25,2.45,-28.6)
}
const {x,y,z,radius,spring}=portal
const firstDisplay=mounts[mounts.length-1].position
const height=spring+radius
const focus=new THREE.Vector3(x,y+height*.49,z)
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

export async function buildPortal(parent,bunny){
  const [{scene:arch},stone,grain,oak,woodNormal]=await Promise.all([
    new GLTFLoader().loadAsync(asset('/models/portal.glb')),
    surface('/textures/hall/concrete_floor-Diffuse.webp',true),
    surface('/textures/hall/concrete_floor-nor_gl.webp'),
    surface('/textures/house/wood_table_001/diff.jpg',true),
    surface('/textures/house/wood_table_001/nor_gl.jpg')
  ])
  arch.name='Ridge portal'
  arch.position.set(x,y,z)
  arch.traverse(part=>{
    if(!part.isMesh)return
    const m=part.material
    part.castShadow=part.receiveShadow=true
    if(m.name==='Flagstones'||m.name==='Travertine'){
      m.map=stone
      m.normalMap=grain
      m.normalScale.setScalar(.85)
      m.color.setScalar(m.name==='Flagstones'?1.29:2.1)
      m.color.b*=1.63
      m.color.r*=.73
      // The rabbit's soft ground shadow also follows it over the raised pavers.
      m.onBeforeCompile=shader=>{
        shader.uniforms.rabbitPos=bunny
        shader.uniforms.sill={value:new THREE.Vector3(x,y,z)}
        shader.vertexShader='varying vec3 surfacePoint;\n'+shader.vertexShader.replace(
          '#include <project_vertex>', '#include <project_vertex>\nsurfacePoint=(modelMatrix*vec4(transformed,1.)).xyz;')
        shader.fragmentShader='uniform vec3 rabbitPos,sill; varying vec3 surfacePoint;\n'+shader.fragmentShader.replace(
          '#include <opaque_fragment>',`
          vec3 delta=(surfacePoint-rabbitPos)*vec3(1.25,1.4,1.);
          float shade=1.-.72*exp(-dot(delta,delta)*9.);
          vec3 local=surfacePoint-sill;
          float warmth=exp(-abs(local.z)*1.9-abs(local.x)*.7);
          outgoingLight=(outgoingLight+vec3(.52,.235,.055)*warmth)*shade;
          #include <opaque_fragment>`)
      }
    }else if(m.name==='Carved oak'){
      m.map=oak
      m.normalMap=woodNormal
      m.color.setScalar(3.15)
      m.normalScale.setScalar(.68)
    }else if(m.name==='Antique brass'){
      m.emissive.setHex(0x552407)
    }
  })
  parent.add(arch)
  const target=new THREE.WebGLRenderTarget(896,560,{depthBuffer:true})
  const uniforms={
    view:{value:target.texture},clock:{value:0},travel:{value:0},shift:{value:0},
    width:{value:radius},spring:{value:spring}
  }
  const gateway=new THREE.Mesh(new THREE.PlaneGeometry(2*radius,height),new THREE.ShaderMaterial({
    uniforms,side:THREE.DoubleSide,toneMapped:false,
    vertexShader:`
      varying vec2 st;
      void main(){
        st=uv;
        gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);
      }`,
    fragmentShader:`
      varying vec2 st;
      uniform sampler2D view;
      uniform float clock,travel,shift,width,spring;
      void main(){
        vec2 p=vec2((st.x-.5)*2.*width,st.y*(spring+width));
        float border=width-length(vec2(p.x,max(0.,p.y-spring)));
        if(border<0.)discard;
        float t=clock*.67;
        float d=min(border,p.y);
        float edge=exp(-4.1*d);
        float ripple=sin(13.*p.y+2.7*t+sin(7.*p.x-t))*.008*edge;
        vec2 uv=st-.5;
        uv.x*=2.*width/(spring+width)/1.6;
        uv.x+=shift+.006*sin(t+p.y*5.)*edge;
        uv.y+=ripple;
        vec3 room=texture2D(view,uv+.5).rgb;
        float beam=sin(p.x*9.+p.y*3.+sin(t*1.3)+ripple*26.);
        vec3 gold=vec3(1.,.61,.19);
        room=room*vec3(1.12,1.02,.91)+gold*(.048+.014*beam);
        room+=gold*(.6*edge+1.6*exp(-28.*d))*(1.+.18*sin(t+5.*p.y));
        room+=travel*vec3(1.,.77,.42)*(.35+1.7*edge);
        gl_FragColor=vec4(room,1.);
        #include <colorspace_fragment>
      }`
  }))
  gateway.position.y=height/2
  arch.add(gateway)

  // One additive draw for the drifting light caught around the two leaves.
  const rnd=random(428)
  const seeds=Float32Array.from({length:96*3},()=>rnd())
  const geometry=new THREE.BufferGeometry()
  geometry.setAttribute('position',new THREE.BufferAttribute(seeds,3))
  const dust=new THREE.Points(geometry,new THREE.ShaderMaterial({
    uniforms,transparent:true,depthWrite:false,blending:THREE.AdditiveBlending,
    vertexShader:`
      uniform float clock,travel;
      varying float light;
      void main(){
        float life=fract(position.y+clock*(.058+position.x*.075));
        float angle=position.z*6.28318;
        float r=.62+position.x*.96;
        vec3 p=vec3(cos(angle)*r+sin(life*8.+angle)*.14,life*3.33,sin(angle)*r+.29);
        p.z+=travel*2.6;
        light=sin(life*3.14159)*(.63+.36*sin(clock*2.8+angle*4.))+travel*.24;
        vec4 v=modelViewMatrix*vec4(p,1.);
        gl_PointSize=clamp((28.+position.x*48.)/max(.1,-v.z),1.,18.);
        gl_Position=projectionMatrix*v;
      }`,
    fragmentShader:`
      varying float light;
      void main(){
        float a=length(gl_PointCoord-.5)*2.;
        gl_FragColor=vec4(1.,.76,.34,light*(exp(-4.*a)+.56*exp(-28.*a*a)));
      }`
  }))
  dust.frustumCulled=false
  arch.add(dust)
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
  const tip=new THREE.Vector3(x,y+height+.57,z)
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
    if(reduced.matches || run<=0 || run>portal.run+1.4 || Math.abs(p.x-x)>.72){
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
    if(Math.hypot(p.x-x,p.z-z)>18)return
    ray.setFromCamera({x:2*e.clientX/innerWidth-1,y:1-2*e.clientY/innerHeight},camera)
    if(ray.ray.intersectPlane(openingPlane,point) && point.y>y &&
      Math.hypot(point.x-x,Math.max(0,point.y-y-spring))<radius)follow()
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
    arch.visible=distance<170
    const near=nearPortal(p.x,p.z) && !riding
    if(shortcut.disabled!==riding)shortcut.disabled=riding
    if(prompt.hidden===near)prompt.hidden=!near
    if(opening && (Math.hypot(p.x-ridge.x,p.z-ridge.z)>.23 || Math.cos(controls.yaw)<.974 || controls.following))welcome(false)
    uniforms.shift.value=clamp((camera.position.x-x)*.019,-.13,.1)
    point.copy(tip).project(camera)
    const show=!near && !riding && distance<18 && Math.abs(point.x)<.72 && point.y<.76 && point.y>-.48 && Math.abs(point.z)<1
    if(marker.hidden===show)marker.hidden=!show
    if(show){
      const css='translate3d('+Math.round((1+point.x)*innerWidth/2)+'px,'+Math.round((1-point.y)*innerHeight/2)+'px,0) translate(-50%,-100%)'
      if(lastMarker!==css){marker.style.transform=css;lastMarker=css}
    }
  }
  return {update,restore,arrive,follow,get busy(){return !!crossing}}
}

