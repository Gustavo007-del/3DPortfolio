import test from 'node:test'
import assert from 'node:assert/strict'
import {Vector3} from 'three'
import {buildWorld,collisions,generateTrees,height,floorHeight,houseMatrix,toHouse,floor,cabins,insideCabin} from '../components/Space/alpenglow/world.js'
import {site,portal,ridge,pathX,pathY,trailHeading,nearPortal,portalBarrier,crossesPortal} from '../components/Space/alpenglow/site.js'
import {arrival} from '../components/Space/alpenglow/portal.js'
import {readFileSync} from 'node:fs'
import {shop,nearShop} from '../components/Space/alpenglow/shop-site.js'
import {dock,dockExit} from '../components/Space/alpenglow/dock.js'
import {boatCommand,moored,advance,afloat} from '../components/Space/alpenglow/boat-motion.js'
import {launch,landing,platformPoint,canBoard,rideState,sampleRide,duration,heading} from '../components/Space/alpenglow/zipline-path.js'

buildWorld()
const trees=generateTrees()
const {clear}=collisions(trees)
test('the old exterior is walkable while the gallery arrival is inside the original house',()=>{
  assert.ok(clear(site.x,site.z))
  assert.ok(arrival.position.z>-37.7 && arrival.position.z<-30)
  assert.ok(arrival.position.clone().applyMatrix4(houseMatrix).applyMatrix4(toHouse).distanceTo(arrival.position)<.001)
  for(const x of [-9,0,9,18,27])for(const z of [-37,-21,-8,0,10,16]){
    const p=new Vector3(x,0,z).applyMatrix4(houseMatrix)
    assert.ok(Math.abs(height(p.x,p.z)-floor)<.001)
    assert.ok(p.applyMatrix4(toHouse).distanceTo(new Vector3(x,0,z))<.001)
  }
})
test('the winding path clears the pillars and stays above the terrain',()=>{
  const {x,z,radius}=portal
  assert.equal(nearPortal(ridge.x,ridge.z),false)
  assert.equal(nearPortal(x,z+1.5),true)
  for(let i=0;i<=100;i++){
    const pz=z+portal.run*i/100
    const x=pathX(pz)
    for(const dx of [-.56,0,.56]){
      assert.ok(clear(x+dx,pz))
      assert.ok(Math.abs(floorHeight(x+dx,pz)-pathY(pz)-.075)<.001)
      assert.ok(height(x+dx,pz)<floorHeight(x+dx,pz))
    }
  }
  for(const s of [-1,1]){
    assert.ok(portalBarrier(x+s*(radius+.1),z))
    assert.ok(portalBarrier(x+s*(radius+.56),z+.74))
    assert.ok(!clear(x+s*(radius+.1),z))
    assert.ok(clear(x+3.65*s,z))
    assert.ok(crossesPortal(x,z+s*.65,x+.2,z-s*.24))
    assert.ok(!crossesPortal(x+s*2,z+.42,x+s*2,z-.42))
  }
  assert.ok(!crossesPortal(x,z+1,x,z+.01))
  assert.ok(!crossesPortal(x,z,x,z))
})
test('guided walks and sprints round both bends and cross the threshold',()=>{
  for(const speed of [4.1,9])for(const dt of [1/60,.05,.07]){
    const damping=1-Math.exp(-14*dt)
    let {x,z}=ridge, vx=0, vz=0, length=0, turns=0, sign=0
    let entered=false
    for(let i=0;i<Math.ceil(8/dt);i++){
      const angle=trailHeading(x,z,speed===9)
      vx+=(-Math.sin(angle)*speed-vx)*damping
      vz+=(-Math.cos(angle)*speed-vz)*damping
      const nx=x+vx*dt,nz=z+vz*dt
      assert.ok(clear(nx,nz))
      assert.ok(Math.abs(nx-pathX(nz))<.36)
      length+=Math.hypot(nx-x,nz-z)
      if(Math.abs(vx)>.3 && Math.sign(vx)!==sign){
        if(sign)turns++
        sign=Math.sign(vx)
      }
      if(crossesPortal(x,z,nx,nz)){entered=true;break}
      x=nx
      z=nz
    }
    assert.ok(entered)
    assert.equal(turns,2)
    assert.ok(length>25 && length<27)
    assert.ok(nearPortal(x,z))
  }
})
test('the web model includes the full trail and a clear, tall basalt arch',()=>{
  const glb=readFileSync(new URL('../public/alpenglow/models/portal.glb',import.meta.url))
  const json=JSON.parse(glb.toString('utf8',20,20+glb.readUInt32LE(12)))
  const parts=json.meshes.flatMap(mesh=>mesh.primitives)
  assert.equal(parts.length,6)
  const path=parts.find(part=>json.materials[part.material].name==='Flagstones')
  const {max}=json.accessors[path.attributes.POSITION]
  assert.ok(max[2]>portal.run && max[2]<portal.run+.6)
  const basalt=parts.find(part=>json.materials[part.material].name==='Basalt')
  assert.ok(json.accessors[basalt.attributes.POSITION].max[1]>portal.spring+portal.crown)
  assert.ok(json.accessors[path.attributes.POSITION].min[0]<-6.5)
  assert.ok(json.extensionsUsed.includes('EXT_meshopt_compression'))
})
test('cabins and shop retain working entrances',()=>{
  const [x,z,a,s]=cabins[0]
  const at=d=>[x+Math.sin(a)*d*s,z+Math.cos(a)*d*s]
  assert.ok(insideCabin(...at(3),.23,[]))
  assert.ok(!insideCabin(...at(3),.23,[{open:true}]))
  for(let v=Math.hypot(shop.x,shop.z);v>=2.14;v-=.09){
    const point=[shop.x+Math.sin(shop.yaw)*v,shop.z+Math.cos(shop.yaw)*v]
    assert.ok(clear(...point))
    if(v<3)assert.ok(nearShop(...point))
  }
  assert.ok(!clear(shop.x,shop.z))
})
test('solo boat boards, steers, and exits onto dry ground',()=>{
  for(let i=0;i<99;i++)assert.equal(floorHeight(dock.x,dock.z-i/10),dock.y)
  const actor={id:'solo',...dockExit()}
  const command=(state,action,now,extras={})=>boatCommand(state,actor,{action,...extras},now,clear)
  let state=command(moored(),'board',1000).boat
  state=command(state,'drive',1100).boat
  assert.deepEqual(state.seats,['solo',null,null,null])
  state=command(state,'steer',1200,{gas:1,steer:.2}).boat
  advance(state,1800)
  assert.ok(state.speed>0 && afloat(state.x,state.z,state.yaw))
  const result=command(state,'leave',1900)
  assert.ok(clear(result.exit.x,result.exit.z))
})
test('zipline clears terrain and both stations are accessible',()=>{
  for(const station of [launch,landing]){
    for(let j=0;j<=60;j++){
      const {x,z}=platformPoint(station,0,j*.09)
      assert.ok(clear(x,z))
      if(j<20)assert.ok(Math.abs(floorHeight(x,z)-station.y)<.001)
    }
  }
  assert.ok(canBoard(launch.x,launch.z))
  const ride=rideState({...launch,yaw:heading},0)
  for(let i=0;i<=1000;i++){
    const p=sampleRide(ride,duration*i/1000)
    assert.ok(p.y>height(p.x,p.z))
  }
})
