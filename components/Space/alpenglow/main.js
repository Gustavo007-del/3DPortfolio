import * as THREE from 'three'
import {asset,buildWorld,generateTrees,lightDir,smooth} from './world.js'
import {portal as gate} from './site.js'
import {u,sky,hills,mountains,randomTexture,sunlight} from './nature.js'
import {lake} from './lake.js'
import {meadow} from './meadow.js'
import {huts,woods,banks} from './forest.js'
import {createRabbit} from './rabbit.js'
import {play} from './play.js'
import {buildZipline,createZipline} from './zipline.js'
import {buildBoat,createBoat} from './boat.js'
import {buildShop,createShop} from './shop.js'
import {cabinDoors} from './doors.js'
import {createMap} from './map.js'
import {buildPortal, guidePortal} from './portal.js'
import {hud} from './hud.js'

// Reuse the starter's world and lighting in the portfolio's R3F render loop.
export async function start({parent,renderer,camera,host,veil,setDpr,enter,signal}) {
  const scene=new THREE.Group()
  scene.name='Alpenglow'
  const root=host.shadowRoot || host.attachShadow({mode:'open'})
  root.innerHTML=hud
  const $=id=>root.getElementById(id)
  const sun=new THREE.DirectionalLight(0xffdfa9,4.7)
  sun.castShadow=true
  sun.shadow.mapSize.set(2048,2048)
  Object.assign(sun.shadow.camera,{left:-19,right:19,top:18,bottom:-18,near:1,far:138})
  sun.shadow.bias=-.00027
  sun.shadow.normalBias=.027
  const ambient=new THREE.HemisphereLight(0xfff8f0,0xe2ce98,1.55)
  scene.add(sun,sun.target,ambient)
  const uniforms={
    sun:u(lightDir),bunny:u(new THREE.Vector3()),clock:u(0),cabinMask:u(new THREE.Vector4()),
    shadowTex:u(null),shadowMat:u(sun.shadow.matrix),seeds:u(randomTexture()),inGallery:u(false),
    dusk:u(0),gate:u(new THREE.Vector2(gate.x,gate.z))
  }
  const loader=new THREE.TextureLoader()
  const maps=Object.entries({grassMap:'grass_ground.jpg',leaves:'leafy_grass.jpg',gravel:'rock_ground.jpg',mountainMap:'granite.webp',rock:'rocky_terrain.jpg'})
    .map(async ([key,path])=>{
      const t=await loader.loadAsync(asset('/textures/'+path))
      t.wrapS=t.wrapT=THREE.RepeatWrapping
      t.anisotropy=key==='grassMap'?8:4
      uniforms[key]=u(t)
    })
  const house=huts(scene), animal=createRabbit(), range=mountains(scene,uniforms)
  const zipline=house.then(({timber})=>buildZipline(scene,timber))
  const boat=house.then(({timber})=>buildBoat(scene,timber,uniforms))
  const shop=house.then(({timber})=>buildShop(scene,timber,uniforms.seeds))
  const portal=buildPortal(scene,uniforms)
  await new Promise(done=>setTimeout(done,20))
  uniforms.field=u(buildWorld())
  const trees=generateTrees()
  const forest=woods(scene,uniforms,trees)
  await new Promise(done=>setTimeout(done,25))
  uniforms.shade=u(sunlight(trees))
  const [{update:updateHuts},drawZipline,drawBoat,rabbit,updateTrees,model]=await Promise.all([house,zipline,boat,animal,forest,portal,shop,range,...maps])
  scene.add(rabbit.root)
  sky(scene,uniforms)
  const terrain=hills(scene,uniforms)
  // The light's depth render target becomes available after the shadow pass.
  terrain.onBeforeRender=()=>{uniforms.shadowTex.value=sun.shadow.map?.texture}
  const grass=meadow(scene,uniforms)
  banks(scene,uniforms)
  const reflect=lake(scene,uniforms,grass,renderer,parent)

  function dispose(){
    scene.removeFromParent()
    reflect.dispose()
    model.dispose()
    sun.shadow.dispose()
    const assets=new Set()
    scene.traverse(o=>{
      if(o.geometry)assets.add(o.geometry)
      if(o.isInstancedMesh)assets.add(o)
      if(o.skeleton)assets.add(o.skeleton)
      if(!o.material)return
      assets.add(o.material)
      for(const map of Object.values(o.material))if(map?.isTexture)assets.add(map)
      for(const uniform of Object.values(o.material.uniforms||{})){
        const map=uniform.value
        if(map?.isTexture && !map.isRenderTargetTexture)assets.add(map)
      }
    })
    for(const asset of assets)asset.dispose()
  }
  if(signal.aborted){dispose();return}
  signal.addEventListener('abort',dispose,{once:true})
  parent.add(scene)
  parent.fog=new THREE.FogExp2(0xa6bac4,.0027)
  let playing=true, quality,automatic,seconds=0,frames=0
  function resize(){
    const w=innerWidth,h=innerHeight
    camera.aspect=w/h
    camera.fov=playing ? (camera.aspect<1.16?Math.min(68,46+22*(1.16-camera.aspect)):46) : 62
    camera.near=playing ? .052 : .035
    camera.updateProjectionMatrix()
    setDpr(Math.min(devicePixelRatio,Math.sqrt(quality.pixels/(w*h))))
  }
  const presets={high:{pixels:3300000,density:1},balanced:{pixels:1780000,density:.77},low:{pixels:1040000,density:.53}}
  function settings(value) {
    automatic=value==='auto'
    quality=presets[value]||presets[matchMedia('(pointer: coarse)').matches?'balanced':'high']
    grass.level(quality.density)
    frames=seconds=0
    resize()
  }
  settings('auto')
  window.addEventListener('resize',resize,{signal})
  const controls=play(camera,rabbit,trees,settings,root,signal)
  const doors=cabinDoors(controls,rabbit,root)
  const store=createShop(controls,rabbit,root)
  const line=createZipline({controls,rabbit,root,draw:drawZipline})
  const launch=createBoat({controls,root,draw:drawBoat})
  controls.onStop=launch.stop
  const map=createMap({root,trees,onOpen:controls.stop,onFace:controls.face,getBoat:launch.position,
    getPlayers:()=>[{id:'solo',name:'Rabbit',self:true,color:'#ffdfa2',...controls.pose(),yaw:controls.yaw}]})
  signal.addEventListener('abort',()=>{map.dispose();root.replaceChildren();parent.fog=null})
  $('map-button').onclick=map.open
  const gateway=guidePortal({model,root,camera,rabbit,controls,enter,veil,signal})
  window.addEventListener('keydown',e=>{
    if(!playing || gateway.busy || host.hidden || e.repeat || e.isComposing || e.ctrlKey || e.altKey || e.metaKey)return
    if(e.code==='KeyM' && map.dialog.open)return map.close()
    if(root.querySelector('dialog[open]'))return
    if(e.code==='KeyM')map.open()
    else if(e.code==='KeyG')launch.drive()
    else if(e.code==='KeyE'){
      if(!$('enter-gallery').hidden)gateway.follow()
      else if(!$('zipline').hidden)line.board()
      else if(!$('boating').hidden)launch.use()
      else if(!$('shop-open').hidden)store.use()
      else doors.use()
    }else return
    e.preventDefault()
  },{signal})
  let time=0
  function mode(active){
    if(active===playing)return
    playing=active
    controls.stop()
    host.classList.remove('hide')
    rabbit.root.visible=active
    uniforms.inGallery.value=!active
    model.arch.visible=active
    resize()
    if(active)gateway.restore()
  }
  function draw(elapsed,active,evening,house){
    mode(active)
    if($('panel').open || document.hidden)return
    if(house && playing)model.capture(renderer,parent,house)
    const dt=Math.min(.07,elapsed)
    time+=dt
    line.update()
    launch.update(dt,time)
    if(playing){
      gateway.update(dt,time)
      doors.update()
      store.update()
    }else gateway.arrive(dt)
    const p=playing?rabbit.root.position:camera.position
    // Twilight is local to the enchanted ridge. Keep the original daylight
    // around the lake and the existing lighting controls inside the house.
    const dusk=playing ? 1-smooth(27,58,Math.hypot(p.x-gate.x,p.z-gate.z)) : 0
    uniforms.dusk.value=dusk
    sun.intensity=playing?4.7-dusk*2.34:4.7-evening*3.4
    ambient.intensity=1.55-dusk*.64
    sun.color.setRGB(1,.738-.27*dusk,.397-.22*dusk)
    updateHuts(controls.doors,p,uniforms.cabinMask.value)
    uniforms.bunny.value.copy(p)
    if(!rabbit.root.visible)uniforms.bunny.value.set(9999,0,9999)
    uniforms.clock.value=time
    updateTrees(camera.position.x,camera.position.z)
    sun.target.position.set(Math.round(p.x),Math.round(p.y),Math.round(p.z))
    sun.position.copy(sun.target.position).addScaledVector(lightDir,65)
    reflect(camera,time)
    if(automatic && !gateway.busy && time>2 && elapsed<.35) {
      seconds+=elapsed
      frames++
      if(seconds>3.5){
        if(frames/seconds<32 && quality!==presets.low) {
          quality=quality===presets.high?presets.balanced:presets.low
          grass.level(quality.density)
          resize()
        }
        frames=seconds=0
      }
    }
  }
  return {draw}
}
