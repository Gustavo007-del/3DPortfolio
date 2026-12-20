import test from 'node:test'
import assert from 'node:assert/strict'
import {Vector3} from 'three'
import {buildWorld,collisions,generateTrees,height,floorHeight,houseMatrix,toHouse,floor,cabins,insideCabin} from '../components/Space/alpenglow/world.js'
import {site,door,nearHouse,outsideDoor,houseBarrier} from '../components/Space/alpenglow/site.js'
import {shop,nearShop} from '../components/Space/alpenglow/shop-site.js'
import {dock,dockExit} from '../components/Space/alpenglow/dock.js'
import {boatCommand,moored,advance,afloat} from '../components/Space/alpenglow/boat-motion.js'
import {launch,landing,platformPoint,canBoard,rideState,sampleRide,duration,heading} from '../components/Space/alpenglow/zipline-path.js'

buildWorld()
const trees=generateTrees()
const {clear}=collisions(trees)
test('house, door marker, return point, terrain and walking route agree',()=>{
  const sill=new Vector3(5,0,-37.7).applyMatrix4(houseMatrix)
  assert.ok(Math.hypot(sill.x-door.x,sill.z-door.z)<.001)
  assert.ok(nearHouse(outsideDoor.x,outsideDoor.z))
  assert.ok(!clear(site.x,site.z) && !clear(door.x,door.z))
  assert.ok(trees.every(t=>!houseBarrier(t.x,t.z,1)))
  for(let i=0;i<=200;i++){
    assert.ok(clear(outsideDoor.x*i/200,outsideDoor.z*i/200))
  }
  for(const x of [-9,0,9,18,27])for(const z of [-37,-21,-8,0,10,16]){
    const p=new Vector3(x,0,z).applyMatrix4(houseMatrix)
    assert.ok(Math.abs(height(p.x,p.z)-floor)<.001)
    assert.ok(p.applyMatrix4(toHouse).distanceTo(new Vector3(x,0,z))<.001)
  }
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
