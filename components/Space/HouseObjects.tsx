import { houseMatrix } from "./alpenglow/world";
import { site } from "./alpenglow/site";
import { Html, RoundedBox, useTexture } from "@react-three/drei";
import { useFrame, useThree } from "@react-three/fiber";
import { useEffect, useMemo, useRef, useState, type ReactNode } from "react";
import * as THREE from "three";
import { projects } from "@/lib/portfolioData";
import { exhibitOrder } from "./galleryTour";
import { ROOMS, interactiveStands } from "./houseLayout";
import styles from "./Gallery.module.css";

type XYZ = [number, number, number];
const portraitLabels = new WeakMap<THREE.Camera, Map<THREE.Group, number>>();

export function ActionLabel({position, children, enabled = true}: {position: XYZ; children: ReactNode; enabled?:boolean}) {
  const anchor = useRef<THREE.Group>(null);
  const point = useMemo(()=>new THREE.Vector3(),[]);
  const { gl, camera } = useThree();
  const [hovered,setHovered] = useState(false);
  useEffect(()=>{
    const pointer=new THREE.Vector2();
    const ray=new THREE.Raycaster();
    const test=(event:PointerEvent)=>{
      if(event.pointerType==="touch" || !anchor.current?.parent)return;
      const rect=gl.domElement.getBoundingClientRect();
      pointer.set((event.clientX-rect.left)/rect.width*2-1,1-(event.clientY-rect.top)/rect.height*2);
      ray.setFromCamera(pointer,camera);
      setHovered(ray.intersectObject(anchor.current.parent,true).length>0);
    };
    const leave=()=>setHovered(false);
    gl.domElement.addEventListener("pointermove",test);
    gl.domElement.addEventListener("pointerleave",leave);
    return ()=>{gl.domElement.removeEventListener("pointermove",test);gl.domElement.removeEventListener("pointerleave",leave);};
  },[gl,camera]);
  const [near,setNear] = useState(false);
  const previous = useRef(false);
  const [primary,setPrimary] = useState(true);
  const lastPrimary = useRef(true);
  useEffect(()=>{const object=anchor.current;return ()=>{if(object)portraitLabels.get(camera)?.delete(object);};},[camera]);
  useFrame(({camera})=>{
    if (!anchor.current) return;
    anchor.current.getWorldPosition(point);
    const distance = point.distanceTo(camera.position)/site.scale;
    point.project(camera);
    const visible = distance < 11 && Math.abs(point.x)<.96 && Math.abs(point.y)<.94 && Math.abs(point.z)<1;
    let entries=portraitLabels.get(camera);
    if(!entries){entries=new Map();portraitLabels.set(camera,entries);}
    if(visible && enabled)entries.set(anchor.current,Math.hypot(point.x,point.y)+distance*.045);
    else entries.delete(anchor.current);
    let winner: THREE.Group | undefined, best=Infinity;
    for(const [object,score] of entries){if(score<best){best=score;winner=object;}}
    const primary=winner===anchor.current;
    if(primary!==lastPrimary.current){lastPrimary.current=primary;setPrimary(primary);}
    if (visible !== previous.current) { previous.current=visible; setNear(visible); }
  });
  return <group ref={anchor} position={position}>{enabled && near && <Html center zIndexRange={[4,1]}><div className={styles.objectActions} data-hovered={hovered} data-primary={primary}>{children}</div></Html>}</group>;
}

function Block({at,size,color}: {at:XYZ; size:XYZ; color:string}) {
  return <mesh position={at}><boxGeometry args={size}/><meshStandardMaterial color={color} roughness={.54}/></mesh>;
}

// All moving parts interpolate from their current pose, including mid-action reversals.
function Moving({active,reduced,from=[0,0,0],to=from,turn=0,axis="x",children}: {
  active:boolean; reduced:boolean; from?:XYZ; to?:XYZ; turn?:number; axis?:"x"|"y"|"z"; children:ReactNode;
}) {
  const ref=useRef<THREE.Group>(null);
  const progress=useRef(0);
  useFrame((_,dt)=>{
    if (!ref.current) return;
    const t=reduced ? Number(active) : THREE.MathUtils.damp(progress.current,Number(active),8,dt);
    progress.current=t;
    const eased=t*t*(3-2*t);
    ref.current.position.set(THREE.MathUtils.lerp(from[0],to[0],eased), THREE.MathUtils.lerp(from[1],to[1],eased), THREE.MathUtils.lerp(from[2],to[2],eased));
    ref.current.rotation[axis]=turn*t;
  });
  return <group ref={ref} position={from}>{children}</group>;
}

function Stand({variant = "console"}: {variant?: "console" | "desk" | "library"}) {
  const wide = variant === "desk" ? 1.55 : variant === "library" ? 1.37 : 1.12;
  const depth = variant === "desk" ? .8 : .64;
  const grain=useTexture("/textures/house/wood_table_001/diff.jpg");
  useEffect(()=>{grain.colorSpace=THREE.SRGBColorSpace;grain.needsUpdate=true;},[grain]);
  return <>
    <RoundedBox position={[0,1.06,0]} args={[wide,.1,depth]} radius={.032} smoothness={2} receiveShadow>
      <meshStandardMaterial map={grain} color="#b39676" roughness={.55}/>
    </RoundedBox>
    {[-(wide/2-.13),wide/2-.13].flatMap(x=>[-(depth/2-.11),depth/2-.11].map(z=><RoundedBox key={x+":"+z} position={[x,.51,z]} rotation-z={x*.055} args={[.085,1.02,.085]} radius={.017} smoothness={2}>
      <meshStandardMaterial map={grain} color="#876e55" roughness={.64}/>
    </RoundedBox>))}
    {[-(depth/2-.1),depth/2-.1].map(z=><Block key={z} at={[0,.96,z]} size={[wide-.21,.15,.07]} color="#77624d"/>)}
  </>;
}

function Curtain({reduced,enabled}: {reduced:boolean; enabled:boolean}) {
  const [open,setOpen]=useState(true);
  const fabric=useTexture("/textures/hall/curtain-linen.webp");
  useEffect(()=>{fabric.colorSpace=THREE.SRGBColorSpace;fabric.needsUpdate=true;},[fabric]);
  const fold=useMemo(()=>{
    const g=new THREE.PlaneGeometry(1,4.9,48,1);
    const p=g.attributes.position;
    for(let i=0;i<p.count;i++) p.setZ(i,.09*Math.cos(p.getX(i)*Math.PI*16));
    g.computeVertexNormals();return g;
  },[]);
  const sunlight=useMemo(()=>{
    const c=document.createElement("canvas");c.width=256;c.height=128;
    const ctx=c.getContext("2d")!;
    ctx.filter="blur(7px)";ctx.fillStyle="#ffe8aa";
    for(let i=0;i<3;i++){ctx.beginPath();ctx.moveTo(40+i*63,12);ctx.lineTo(94+i*63,12);ctx.lineTo(72+i*63,115);ctx.lineTo(18+i*63,115);ctx.fill();}
    return new THREE.CanvasTexture(c);
  },[]);
  useEffect(()=>()=>{fold.dispose();sunlight.dispose();},[fold,sunlight]);
  const panels=useRef<THREE.Group>(null), patch=useRef<THREE.Mesh>(null);
  const spread=useRef(1);
  useFrame((_,dt)=>{
    spread.current=reduced ? +open : THREE.MathUtils.damp(spread.current,+open,6,dt);
    const w=6.85-5.85*spread.current;
    panels.current?.children.forEach((child,i)=>{child.scale.x=w;child.scale.z=1+spread.current*.8;child.position.x=(i?1:-1)*(6.85-w/2);});
    if(patch.current)patch.current.scale.x=.08+.92*spread.current;
  });
  const toggle=()=>setOpen(v=>!v);
  return <group position={[18.2,0,10.44]}>
    <group ref={panels}>{[-1,1].map(side=><mesh key={side} geometry={fold} position={[side*6.35,2.9,0]}><meshStandardMaterial map={fabric} color="#eee4ce" side={THREE.DoubleSide}/></mesh>)}</group>
    <group position={[5.85,0,-.18]} onClick={e=>{if(enabled && e.delta<5){e.stopPropagation();toggle();}}}>
      <Block at={[0,3.6,0]} size={[.034,3.6,.034]} color="#b08e52"/>
      <mesh position-y={1.79}><sphereGeometry args={[.12,12,8]}/><meshStandardMaterial color="#bd9658" metalness={.65}/></mesh>
    </group>
    <ActionLabel position={[4.4,2,-.22]} enabled={enabled}><button onClick={toggle}>{open?"Close":"Open"} curtains</button></ActionLabel>
    <mesh ref={patch} position={[0,.012,-2.35]} rotation-x={-Math.PI/2}><planeGeometry args={[8,3.7]}/><meshBasicMaterial map={sunlight} transparent opacity={.18} depthWrite={false}/></mesh>
  </group>;
}

function ReadingDesk({kind,position,enabled,reduced}: {kind:"map"|"book";position:XYZ;enabled:boolean;reduced:boolean}) {
  const [open,setOpen]=useState(false),[page,setPage]=useState(0);
  const dialog=useRef<HTMLDialogElement>(null);
  const project=projects[exhibitOrder[page]];
  const toggle=()=>setOpen(v=>!v);
  return <group position={position}>
    <group onClick={e=>{if(enabled && e.delta<5){e.stopPropagation();toggle();}}}><Stand variant={kind === "map" ? "desk" : "library"}/>
      {kind==="map"? <Moving active={open} reduced={reduced} from={[0,.96,.13]} to={[0,.96,.68]}>
        <Block at={[0,0,0]} size={[1.25,.14,.63]} color="#705341"/><Block at={[0,.083,0]} size={[.96,.015,.48]} color="#e9daba"/>
      </Moving>:<group position-y={1.17}><Block at={[0,0,0]} size={[.8,.06,.56]} color="#ead9b5"/>
        <Moving active={open} reduced={reduced} from={[-.4,.055,0]} axis="z" turn={2.95}><Block at={[.4,0,0]} size={[.81,.035,.58]} color="#294539"/></Moving></group>}
    </group>
    <ActionLabel position={[0,1.65,0]} enabled={enabled}>
      <button aria-expanded={open} onClick={toggle}>{open?"Close":"Open"} {kind==="map"?"drawer":"sketchbook"}</button>
      {open && <button onClick={()=>dialog.current?.showModal()}>{kind==="map"?"Unfold plan":"Read pages"}</button>}
      <dialog ref={dialog} className={styles.houseDialog} aria-label={kind==="map"?"House floor plan":"Project sketchbook"}>
        <button autoFocus onClick={()=>dialog.current?.close()}>Close ×</button>
        {kind==="map"? <><h2>House floor plan</h2><p>You are in the study. Choose a room to visit.</p><div className={styles.roomMap}>{ROOMS.map((room,i)=><button key={room.name} style={{gridColumn:room.x===0?1:2,gridRow:room.z===6?3:room.z===-8?2:1}} aria-current={i===1?"location":undefined} onClick={()=>{
          dialog.current?.close();const chapter=document.querySelector<HTMLElement>(`[data-project-index="${exhibitOrder.find(index=>Math.floor(index/2)===i)}"]`);
          chapter?.scrollIntoView({behavior:reduced?"instant":"smooth"});
        }}>{room.name}</button>)}</div></>:<>
          <h2>{project.title}</h2><img src={`/exhibits/${project.slug}.jpg`} alt={project.title+" project preview"}/>
          <p>{project.decision}</p><div><button disabled={page===0} onClick={()=>setPage(page-1)}>Previous page</button><button disabled={page===projects.length-1} onClick={()=>setPage(page+1)}>Next page</button></div>
        </>}
      </dialog>
    </ActionLabel>
  </group>;
}

function ProjectedFilm() {
  const [screen,setScreen]=useState<THREE.VideoTexture | null>(null);
  useEffect(()=>{
    const clip=projects.find(project=>project.slug==="movie-booking-system")?.demoVideo;
    if(!clip)return;
    const video=document.createElement("video");
    video.muted=true;video.playsInline=true;video.loop=true;video.src=clip;
    const texture=new THREE.VideoTexture(video);texture.colorSpace=THREE.SRGBColorSpace;
    setScreen(texture);
    const update=()=>{if(document.hidden)video.pause();else void video.play().catch(()=>{});};
    document.addEventListener("visibilitychange",update);update();
    return ()=>{document.removeEventListener("visibilitychange",update);video.pause();video.removeAttribute("src");video.load();texture.dispose();};
  },[]);
  return screen ? <mesh position={[1.5,2.65,-19.14]}><planeGeometry args={[4.38,2.46]}/><meshBasicMaterial map={screen} toneMapped={false}/></mesh> : null;
}

function Projector({active,toggle,enabled,reduced}: {active:boolean;toggle:()=>void;enabled:boolean;reduced:boolean}) {
  const reels=useRef<THREE.Group>(null);
  useFrame((_,dt)=>{if(active && !reduced)reels.current?.children.forEach(r=>r.rotation.z-=dt*2.4);});
  const projector=useMemo(()=>new THREE.Vector3(4,0,-17.65).applyMatrix4(houseMatrix),[]);
  useFrame(({camera})=>{
    if(active && camera.position.distanceTo(projector)>11*site.scale) toggle();
  });
  return <group position={interactiveStands.projector}>
    <group onClick={e=>{if(enabled && e.delta<5){e.stopPropagation();toggle();}}}><Stand/>
      <Block at={[0,1.4,0]} size={[.74,.52,.38]} color="#38443d"/>
      <Block at={[0,1.42,-.28]} size={[.22,.22,.25]} color={active?"#ffe0a3":"#3e3932"}/>
      <group ref={reels}>{[-.22,.22].map(x=><group key={x} position={[x,1.78,0]}>
        <mesh><torusGeometry args={[.22,.035,6,20]}/><meshStandardMaterial color="#bdab8b"/></mesh>
        <Block at={[0,0,0]} size={[.42,.035,.035]} color="#bdab8b"/><Block at={[0,0,0]} size={[.035,.42,.035]} color="#bdab8b"/>
      </group>)}</group>
    </group>
    <ActionLabel position={[0,2.2,0]} enabled={enabled}><button onClick={toggle}>{active?"Stop":"Start"} projector</button></ActionLabel>
  </group>;
}

export function HouseObjects({enabled,reduced,evening,setEvening,projecting,setProjecting}: {
 enabled:boolean; reduced:boolean; evening:boolean; setEvening:(value:boolean)=>void; projecting:boolean; setProjecting:(value:boolean)=>void;
}) {
  const [lifted,setLifted]=useState(false);
  return <>
    <group position={[8.85,1.6,3.4]} rotation-y={-Math.PI/2}>
      <group onClick={e=>{if(enabled && e.delta<5){e.stopPropagation();setEvening(!evening);}}}>
        <Block at={[0,0,0]} size={[.38,.58,.055]} color="#a88a58"/>
        <Moving active={evening} reduced={reduced} from={[0,0,.06]} turn={.4}><Block at={[0,0,0]} size={[.19,.35,.09]} color="#ece1c9"/></Moving>
      </group><ActionLabel position={[0,.48,.1]} enabled={enabled}><button onClick={()=>setEvening(!evening)}>{evening?"Daylight":"Evening light"}</button></ActionLabel>
    </group>
    <Curtain enabled={enabled} reduced={reduced}/>
    <ReadingDesk kind="map" position={interactiveStands.map} enabled={enabled} reduced={reduced}/>
    <ReadingDesk kind="book" position={interactiveStands.book} enabled={enabled} reduced={reduced}/>
    {projecting && enabled && <ProjectedFilm/>}
    <Projector active={projecting} toggle={()=>setProjecting(!projecting)} enabled={enabled} reduced={reduced}/>
    <group position={interactiveStands.telephone}>
      <group onClick={e=>{if(enabled && e.delta<5){e.stopPropagation();setLifted(!lifted);}}}><Stand/>
        <Block at={[0,1.22,0]} size={[.54,.14,.4]} color="#2a3732"/>
        <Moving active={lifted} reduced={reduced} from={[0,1.36,0]} to={[.22,1.67,0]} axis="z" turn={.32}>
          <Block at={[0,0,0]} size={[.65,.085,.13]} color="#202723"/>
          {[-.27,.27].map(x=><Block key={x} at={[x,-.045,0]} size={[.14,.16,.18]} color="#202723"/>)}
        </Moving>
      </group>
      <ActionLabel position={[0,1.96,0]} enabled={enabled}><button onClick={()=>setLifted(!lifted)}>{lifted?"Return receiver":"Lift telephone"}</button>{lifted && <><a href="tel:+919061444017">Call Asa</a><a href="mailto:shijilkt27@gmail.com">Email Asa</a></>}</ActionLabel>
    </group>
  </>;
}
