import { useEffect, useMemo, useRef, useState } from "react";
import { useFrame, type ThreeEvent } from "@react-three/fiber";
import { useTexture } from "@react-three/drei";
import * as THREE from "three";
import { cabinetLocations } from "./houseLayout";
import { solarCareLogo } from "./galleryTour";

import { ActionLabel } from "./HouseObjects";
import { projects } from "@/lib/portfolioData";

type PanelProps = {
  position: [number, number, number];
  size: [number, number, number];
  finish: THREE.Material;
};
const unitBox = new THREE.BoxGeometry(1, 1, 1);

function SolarCarePanel() {
  const logo = useTexture(solarCareLogo);
  useEffect(() => {
    logo.colorSpace = THREE.SRGBColorSpace;
    logo.needsUpdate = true;
  }, [logo]);
  return <group rotation-x={-.32}>
    <mesh>
      <boxGeometry args={[.35,.2,.025]}/>
      <meshBasicMaterial color="#000" toneMapped={false}/>
    </mesh>
    <mesh position-z={.013}>
      <planeGeometry args={[.17,.17]}/>
      <meshBasicMaterial map={logo} transparent toneMapped={false}/>
    </mesh>
  </group>;
}

function Panel({ position, size, finish }: PanelProps) {
  return <mesh position={position} scale={size} geometry={unitBox} material={finish} dispose={null} receiveShadow />;
}

function Cabinet({ location, wood, brass, reduced, enabled, select }: {
  location: typeof cabinetLocations[number]; wood: THREE.Material; brass: THREE.Material;
  reduced: boolean; enabled: boolean; select:(index:number)=>void;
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
    <ActionLabel position={[0,height+.27,.36]} enabled={enabled}><button onClick={()=>setOpen(v=>!v)}>{open?"Close":"Open"} {location.name}</button></ActionLabel>
    {location.name==="Living room cupboard" && open && <group position={[0,height/2+.16,.09]}>
      {["Cinema ticket","Island miniature","Solar panel"].map((name,i)=>{
        const activate=()=>{
          if(i===2){window.open("https://play.google.com/store/apps/details?id=com.solarcare.app","_blank","noopener,noreferrer");return;}
          select(projects.findIndex(p=>p.slug===(i===0?"movie-booking-system":"3d-island-portfolio")));
        };
        return <group key={name} position-x={(i-1)*.48} onClick={event=>{event.stopPropagation();if(enabled && event.delta<5)activate();}}>
          {i===0 && <mesh rotation-x={-.32}><boxGeometry args={[.35,.2,.025]}/><meshStandardMaterial color="#eeb979"/></mesh>}
          {i===1 && <mesh><coneGeometry args={[.18,.23,7]}/><meshStandardMaterial color="#739560"/></mesh>}
          {i===2 && <SolarCarePanel/>}
        </group>;
      })}
      <ActionLabel position={[0,-.5,.4]} enabled={enabled}>
        <button onClick={()=>select(projects.findIndex(p=>p.slug==="movie-booking-system"))}>Cinema ticket</button>
        <button onClick={()=>select(projects.findIndex(p=>p.slug==="3d-island-portfolio"))}>Island</button>
        <a href="https://play.google.com/store/apps/details?id=com.solarcare.app" target="_blank" rel="noreferrer">Solar Care ↗</a>
      </ActionLabel>
    </group>}
    {[-1,1].map((side,index) => <group key={side} ref={node => { hinges.current[index] = node; }} position={[side*(width/2-.01),height/2,.33]}>
      <Panel position={[-side*leaf/2,0,0]} size={[leaf,height-.025,.055]} finish={wood}/>
      <Panel position={[-side*(leaf-.105),height*.09,.06]} size={[.038,.21,.09]} finish={brass}/>
    </group>)}
  </group>;
}

export default function Cabinetry({ reduced, enabled, select }: { reduced: boolean; enabled: boolean; select:(index:number)=>void }) {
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
  return <>{cabinetLocations.map(location => <Cabinet select={select} key={location.name} location={location} wood={wood} brass={brass} reduced={reduced} enabled={enabled}/>)}</>;
}
