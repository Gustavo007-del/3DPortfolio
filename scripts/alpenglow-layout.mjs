// Write the same terrain and scenery used in the web page to a temporary
// build directory for Blender. Run via alpenglow-scene.py.
import { writeFileSync, mkdirSync } from 'node:fs'
import { join } from 'node:path'
import * as THREE from 'three'
import { houseMatrix, buildWorld, generateTrees, cabins, height, floorHeight, lightDir, random, forest } from '../components/Space/alpenglow/world.js'
import { ridge, portal, onTrail } from '../components/Space/alpenglow/site.js'
import { hills } from '../components/Space/alpenglow/nature.js'
import { banks } from '../components/Space/alpenglow/forest.js'

const folder=process.argv[2]
mkdirSync(folder,{recursive:true})
function write(name,data) {
  writeFileSync(join(folder,name+'.bin'),Buffer.from(data.buffer,data.byteOffset,data.byteLength))
}
buildWorld()
const land=new THREE.Scene()
hills(land,{})
const coords=land.children[0].geometry.attributes.position
write('terrain',coords.array)
const cover=new Float32Array(coords.count)
for(let i=0;i<cover.length;i++)cover[i]=forest(coords.getX(i),coords.getZ(i))
write('forest',cover)
const beach=new THREE.Scene()
banks(beach,{rock:{value:null}})
const [stones,reeds]=beach.children
write('reeds',reeds.geometry.attributes.position.array)
write('reed-colors',reeds.geometry.attributes.color.array)
write('stone',stones.geometry.attributes.position.array)
write('stone-offsets',stones.instanceMatrix.array.slice(0,stones.count*16))
write('stone-colors',stones.instanceColor.array.slice(0,stones.count*3))
const trees=generateTrees()
const forestData=new Float32Array(trees.length*7)
for(const [i,t] of trees.entries())forestData.set([t.x,t.y,t.z,t.h,t.type,t.variation,t.r],i*7)
write('trees',forestData)
const rng=random(741)
const ground=[]
// Representative editable grass and wildflowers at the starting camera.
for(let i=0;i<42800;i++){
  const x=ridge.x+1.5+(rng()-.5)*14,z=ridge.z+rng()*(portal.run+5)-portal.run-2
  if(onTrail(x,z,.04))continue
  ground.push(x,height(x,z),z,rng(),rng(),rng())
}
write('plants',new Float32Array(ground))
writeFileSync(join(folder,'scene.json'),JSON.stringify({house:houseMatrix.toArray(),cabins,sun:lightDir.toArray(),ridge,portal,spawn:floorHeight(ridge.x,ridge.z)}))

