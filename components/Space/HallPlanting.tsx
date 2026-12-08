import * as THREE from "three";
import { useEffect, useMemo, useRef } from "react";
import { useFrame } from "@react-three/fiber";

function randomSequence() {
  let state = 257;
  return () => ((state = (Math.imul(state, 1664525) + 1013904223) >>> 0) / 4294967296);
}

// Beds are measured from the front and east panes. Keep the paving strip clear.
export function Grass({density}: {density:number}) {
  const time = useMemo(() => ({value:0}), []);
  const blades = useMemo(() => {
    const geometry = new THREE.BufferGeometry();
    geometry.setAttribute("position", new THREE.Float32BufferAttribute([-.025,0,0,.025,0,0,-.013,.16,.025,.013,.16,.025,0,.29,.085],3));
    geometry.setIndex([0,1,2,1,3,2,2,3,4]);
    geometry.computeVertexNormals();
    const material = new THREE.MeshStandardMaterial({side:THREE.DoubleSide,roughness:.92});
    material.onBeforeCompile = shader => {
      shader.uniforms.uTime=time;
      shader.vertexShader="uniform float uTime; varying float vTip;\n"+shader.vertexShader.replace("#include <begin_vertex>",`#include <begin_vertex>
        vTip = position.y / .29;
        vec2 bladePosition = instanceMatrix[3].xz;
        transformed.x += vTip*vTip*(.022*sin(uTime*1.3+bladePosition.x*.8+bladePosition.y*.3)+.012*sin(uTime+bladePosition.y));
      `);
      shader.fragmentShader="varying float vTip;\n"+shader.fragmentShader.replace("#include <color_fragment>",`#include <color_fragment>
        diffuseColor.rgb *= mix(vec3(.55,.59,.45),vec3(1.18,1.14,.83),vTip);`).replace("#include <emissivemap_fragment>","#include <emissivemap_fragment>\ntotalEmissiveRadiance += diffuseColor.rgb*(.07+.11*vTip);");
    };
    const mesh=new THREE.InstancedMesh(geometry,material,density);
    const rand=randomSequence(), obj=new THREE.Object3D(), tint=new THREE.Color();
    for(let i=0;i<mesh.count;) {
      const front=rand()<.78, depth=rand()**1.9;
      const x=front?-7+rand()*20:7+depth*7;
      const z=front?6+depth*19:-6+rand()*12;
      if(front && Math.abs(x-(3+.13*z))<.9) continue;
      obj.position.set(x,-.165,z);
      obj.rotation.set(rand()*.18,rand()*Math.PI*2,rand()*.22-.11);
      obj.scale.setScalar(.5+rand()*.85);
      obj.updateMatrix(); mesh.setMatrixAt(i,obj.matrix);
      tint.setHSL(.20+rand()*.038,.31+rand()*.17,.29+rand()*.12);
      mesh.setColorAt(i++,tint);
    }
    mesh.receiveShadow=true; mesh.computeBoundingSphere();return mesh;
  },[time,density]);
  useFrame((_,dt)=>{time.value+=Math.min(dt,.1)});
  useEffect(()=>()=>{blades.dispose();blades.geometry.dispose();(blades.material as THREE.Material).dispose()},[blades]);
  return <primitive object={blades}/>;
}

export function Border({flowers=false}:{flowers?:boolean}) {
  const ref=useRef<THREE.InstancedMesh>(null);
  const count=flowers?280:160;
  useEffect(()=>{
    const mesh=ref.current!;
    const rand=randomSequence(),obj=new THREE.Object3D(),color=new THREE.Color();
    for(let i=0;i<count;i++){
      const group=Math.floor(i/(flowers?14:20)),angle=rand()*Math.PI*2,r=rand();
      const x=flowers?-5+group*.85:-5+(group%4)*4.6;
      const z=flowers?8+Math.sin(group)*.9:15+Math.floor(group/4)*5;
      obj.position.set(x+Math.cos(angle)*r,flowers?.08+r*.13:.3+(1-r)*1.45,z+Math.sin(angle)*r);
      obj.scale.setScalar(flowers?.035+rand()*.04:.45+rand()*.66);
      obj.rotation.y=angle;obj.updateMatrix();mesh.setMatrixAt(i,obj.matrix);
      color.set(flowers?(i%3?"#ede1b4":"#b492bc"):(i%3?"#728450":"#586e47"));mesh.setColorAt(i,color);
    }
    mesh.instanceMatrix.needsUpdate=true;mesh.computeBoundingSphere();
  },[flowers,count]);
  return <instancedMesh ref={ref} args={[undefined,undefined,count]} receiveShadow><icosahedronGeometry args={[1,1]}/><meshStandardMaterial roughness={.95}/></instancedMesh>;
}
