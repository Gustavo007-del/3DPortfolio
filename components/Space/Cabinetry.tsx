import { useEffect, useMemo, useRef, useState } from "react";
import { useFrame, type ThreeEvent } from "@react-three/fiber";
import { useTexture } from "@react-three/drei";
import * as THREE from "three";
import { cabinetLocations } from "./houseLayout";

type PanelProps = {
  position: [number, number, number];
  size: [number, number, number];
  finish: THREE.Material;
};
const unitBox = new THREE.BoxGeometry(1, 1, 1);

function Panel({ position, size, finish }: PanelProps) {
  return <mesh position={position} scale={size} geometry={unitBox} material={finish} dispose={null} receiveShadow />;
}

function Cabinet({ location, wood, brass, reduced, enabled }: {
  location: typeof cabinetLocations[number]; wood: THREE.Material; brass: THREE.Material;
  reduced: boolean; enabled: boolean;
}) {
  const { x, z, rotation, width, height } = location;
  const [open, setOpen] = useState(false);
  const hinges = useRef<Array<THREE.Group | null>>([]);
  const progress = useRef(0);
  useFrame((_, dt) => {
    const goal = open ? 1 : 0;
    if (progress.current === goal) return;
    const next = reduced ? goal : THREE.MathUtils.damp(progress.current, goal, 7, dt);
    progress.current = Math.abs(goal - next) < .001 ? goal : next;
    hinges.current.forEach((hinge, index) => {
      if (hinge) hinge.rotation.y = (index === 0 ? -1 : 1) * progress.current * 1.52;
    });
  });
  function toggle(event: ThreeEvent<MouseEvent>) {
    if (!enabled || event.delta > 5) return;
    event.stopPropagation();
    setOpen(value => !value);
  }
  const leaf = width / 2 - .018;
  return <group position={[x, .08, z]} rotation-y={rotation} onClick={toggle}>
    <Panel position={[0, height/2, -.27]} size={[width,height,.075]} finish={wood}/>
    {[-1,1].map(side => <Panel key={side} position={[side*(width/2-.04),height/2,0]} size={[.08,height,.6]} finish={wood}/>)}
    {[.045,height/2,height-.045].map(y => <Panel key={y} position={[0,y,0]} size={[width,.09,.61]} finish={wood}/>)}
    {[-1,1].map((side,index) => <group key={side} ref={node => { hinges.current[index] = node; }} position={[side*(width/2-.01),height/2,.33]}>
      <Panel position={[-side*leaf/2,0,0]} size={[leaf,height-.025,.055]} finish={wood}/>
      <Panel position={[-side*(leaf-.105),height*.09,.06]} size={[.038,.21,.09]} finish={brass}/>
    </group>)}
  </group>;
}

export default function Cabinetry({ reduced, enabled }: { reduced: boolean; enabled: boolean }) {
  const [map, normalMap, roughnessMap, metalRoughness] = useTexture([
    "/textures/house/wood_table_001/diff.jpg", "/textures/house/wood_table_001/nor_gl.jpg",
    "/textures/house/wood_table_001/rough.jpg", "/textures/house/metal_plate/rough.jpg"
  ]);
  const [wood, brass] = useMemo(() => {
    map.colorSpace = THREE.SRGBColorSpace;
    return [
      new THREE.MeshStandardMaterial({map, normalMap, normalScale:new THREE.Vector2(.22,.22), roughnessMap, color:"#c8a37c"}),
      new THREE.MeshStandardMaterial({color:"#dab887", metalness:.78, roughness:.5, roughnessMap:metalRoughness})
    ];
  }, [map,normalMap,roughnessMap,metalRoughness]);
  useEffect(() => () => {wood.dispose(); brass.dispose();}, [wood,brass]);
  return <>{cabinetLocations.map(location => <Cabinet key={location.name} location={location} wood={wood} brass={brass} reduced={reduced} enabled={enabled}/>)}</>;
}
