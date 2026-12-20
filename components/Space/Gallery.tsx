"use client";

import { Suspense, useCallback, useEffect, useMemo, useRef, useState } from "react";
import Link from "next/link";
import { Canvas, ThreeEvent, useFrame, useThree } from "@react-three/fiber";
import { start } from "./alpenglow/main";
import { houseMatrix } from "./alpenglow/world";
import { site } from "./alpenglow/site";
import * as THREE from "three";
import { projects, type Project } from "@/lib/portfolioData";
import styles from "./Gallery.module.css";
import ExhibitGuide from "./ExhibitGuide";
import GardenTerrace from "./GardenTerrace";
import GardenHall from "./GardenHall";
import GalleryArchitecture from "./GalleryArchitecture";
import { HouseObjects } from "./HouseObjects";
import Cabinetry from "./Cabinetry";
import DecorativePhotos from "./DecorativePhotos";
import { makeTourRail } from "./tourMotion";
import { houseCameraPath, cameraEase } from "./cameraPath";
import displayMounts from "@/public/models/house-gallery/mounts.json";
import { adjacentExhibit, entranceCards, exhibitNumber, tour, type TourStop } from "./galleryTour";
import { roomFor, safeHousePosition } from "./houseLayout";

const WORK = projects;
const START = new THREE.Vector3(-5, 4.1, -59);
const INTRO = new THREE.Vector3(-4, 4, -58);
const DOOR_LOOK = new THREE.Vector3(8, 2.45, -37.7);

const sand = "#bca987";
type Pose = { position: THREE.Vector3; target: THREE.Vector3 };
type Mode = "intro" | "explore" | "focus";

function positionFor(index: number) {
  const side = index % 2 === 0 ? -1 : 1;
  const mount = displayMounts[index];
  return { x: mount.position[0], z: mount.position[2], side };
}

// Leave the picture-hanging bay on the opposite side of the exhibit text.
function plaqueSide(index: number) {
  return [0, 2, 5].includes(index) ? 1 : -1;
}

function focusPose(index: number, aspect = 1.7): Pose {
  const mount = displayMounts[index];
  const [x, y, z] = mount.position;
  const compact = aspect < 1;
  const offset = compact ? 0 : plaqueSide(index) * 1.45;
  const distance = compact ? Math.max(5.4, 4.5 / aspect) : Math.max(5.8, 7.4 / aspect);
  const centerX = x + Math.cos(mount.rotation) * offset;
  const centerZ = z - Math.sin(mount.rotation) * offset;
  // Local +Z is the inward-facing wall normal, including end-wall mounts.
  return {
    position: new THREE.Vector3(centerX + Math.sin(mount.rotation) * distance, 2.65, centerZ + Math.cos(mount.rotation) * distance),
    target: new THREE.Vector3(centerX, compact ? y - .85 : y, centerZ),
  };
}

function stopPose(stop: TourStop, aspect: number): Pose {
  switch (stop.kind) {
    case "courtyard": return {position: INTRO, target: DOOR_LOOK};
    case "entry": return {position: new THREE.Vector3(5,2.35,-34.3), target: new THREE.Vector3(1,2.45,-28.6)};
    case "hall": return {position: new THREE.Vector3(18.2,2.65,4), target: new THREE.Vector3(20.5,2.4,16)};
    case "contact": return {position: new THREE.Vector3(2.6,2.65,3.1), target: new THREE.Vector3(-1,3.55,13.8)};
    case "project": return focusPose(stop.id,aspect);
  }
}

// Longer walks get more scroll distance. Measure actual section offsets so the
// DOM, native scrollbar, keyboard navigation and camera all share one timeline.
function useTourPosition() {
  const position = useRef(0);
  const [chapter,setChapter] = useState(0);
  const track = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const el = track.current;
    if (!el) return;
    const sections = Array.from(el.querySelectorAll<HTMLElement>("[data-stop]"));
    let offsets: number[] = [];
    const read = () => {
      const y = window.scrollY;
      let i = 0;
      while (i+1<offsets.length && y>=offsets[i+1]) i++;
      const span = offsets[i+1]-offsets[i];
      position.current = i+(span>0 ? THREE.MathUtils.clamp((y-offsets[i])/span,0,1) : 0);
      setChapter(Math.round(position.current));
    };
    const measure = () => {
      const poses = tour.map(stop => stopPose(stop,window.innerWidth/window.innerHeight));
      for (let i=0; i<sections.length-1; i++) {
        const metres = houseCameraPath(poses[i].position,poses[i+1].position).getLength();
        sections[i].style.setProperty("--chapter-length", Math.round(100*THREE.MathUtils.clamp(.9+metres/17,1.12,2.6))+"svh");
      }
      const max = Math.max(0,document.documentElement.scrollHeight-window.innerHeight);
      offsets = sections.map(section=>Math.min(max,section.getBoundingClientRect().top+window.scrollY));
      read();
    };
    measure();
    window.addEventListener("resize",measure);
    window.addEventListener("scroll",read,{passive:true});
    return () => {window.removeEventListener("resize",measure); window.removeEventListener("scroll",read);};
  },[]);
  return {track,position,chapter};
}

function useReducedMotion() {
  const [reduced, setReduced] = useState(false);
  useEffect(() => {
    const query = window.matchMedia("(prefers-reduced-motion: reduce)");
    const update = () => setReduced(query.matches);
    update(); query.addEventListener("change", update);
    return () => query.removeEventListener("change", update);
  }, []);
  return reduced;
}

function makePoster(project: Project, index: number) {
  const canvas = document.createElement("canvas"); canvas.width = 768; canvas.height = 432;
  const context = canvas.getContext("2d")!;
  const colors = ["#b99c7b", "#a2afa0", "#b7aaa0", "#baa68b", "#a4a9ab"];
  const accent = colors[index % colors.length];
  function paint(t: number) {
    const w = canvas.width, h = canvas.height;
    const gradient = context.createLinearGradient(0, 0, w, h); gradient.addColorStop(0, "#302c28"); gradient.addColorStop(1, "#171717");
    context.fillStyle = gradient; context.fillRect(0, 0, w, h);
    context.strokeStyle = "#ffffff12"; context.lineWidth = 1;
    for (let x = 32; x < w; x += 48) { context.beginPath(); context.moveTo(x, 0); context.lineTo(x, h); context.stroke(); }
    for (let y = 24; y < h; y += 48) { context.beginPath(); context.moveTo(0, y); context.lineTo(w, y); context.stroke(); }
    const drift = Math.sin(t * 0.00065) * 18;
    context.strokeStyle = accent; context.lineWidth = 2;
    for (let n = 0; n < 5; n++) {
      const cx = 520 + Math.sin(n * 1.9 + t * 0.0005) * (52 + n * 22);
      const cy = 206 + Math.cos(n * 1.4 + t * 0.0004) * (38 + n * 18);
      context.globalAlpha = 0.13 + n * 0.07; context.beginPath(); context.arc(cx + drift, cy, 32 + n * 22, 0, Math.PI * 2); context.stroke();
    }
    context.globalAlpha = 1;
    context.fillStyle = accent; context.font = "500 13px monospace"; context.fillText(`EXHIBIT ${exhibitNumber(index)}  /  LIVE STUDY`, 46, 60);
    context.fillStyle = "#f2eee3"; context.font = "500 39px Arial";
    const words = project.title.split(" "); let line = "", y = 174;
    for (const word of words) { if (context.measureText(`${line} ${word}`).width > 410) { context.fillText(line, 46, y); y += 49; line = word; } else line += `${line ? " " : ""}${word}`; }
    context.fillText(line, 46, y);
    context.fillStyle = "#b2c3bd"; context.font = "15px monospace"; context.fillText(project.tags.slice(0, 3).join("  /  ").slice(0, 58), 46, 344);
    context.fillStyle = accent; context.fillRect(46, 374, 180 + Math.sin(t * 0.001) * 35, 2);
  }
  paint(0);
  const texture = new THREE.CanvasTexture(canvas); texture.colorSpace = THREE.SRGBColorSpace; texture.anisotropy = 2;
  return { texture, paint };
}

function WallPlaque({ project, index, open }: { project: Project; index: number; open: () => void }) {
  const texture = useMemo(() => {
    const canvas = document.createElement("canvas");
    canvas.width = 768;
    canvas.height = 840;
    const ctx = canvas.getContext("2d")!;
    const inset = 22;
    const width = canvas.width - inset * 2;
    function paragraph(text: string, y: number, leading: number) {
      let line = "";
      for (const word of text.split(" ")) {
        const next = line ? line + " " + word : word;
        if (line && ctx.measureText(next).width > width) {
          ctx.fillText(line, inset, y);
          y += leading;
          line = word;
        } else line = next;
      }
      ctx.fillText(line, inset, y);
      return y + leading;
    }
    ctx.fillStyle = "#60472f";
    ctx.fillRect(inset, 50, 78, 5);
    ctx.font = "600 29px Arial";
    ctx.fillText(`WORK   /   ${exhibitNumber(index)}`, 124, 63);
    ctx.fillStyle = "#241f1b";
    ctx.font = "italic 80px Georgia";
    const bodyY = paragraph(project.title, 183, 86) + 18;
    ctx.font = "39px Arial";
    const tagsY = paragraph(project.outcome, bodyY, 50) + 16;
    ctx.font = "600 28px Arial";
    ctx.fillStyle = "#514635";
    ctx.fillText(project.tags.slice(0, 3).join("   ·   "), inset, tagsY, width);
    ctx.font = "600 34px Arial";
    ctx.fillText("Open project   ↗", inset, tagsY + 76);
    ctx.fillRect(inset, tagsY + 91, 255, 2);
    const map = new THREE.CanvasTexture(canvas);
    map.colorSpace = THREE.SRGBColorSpace;
    map.anisotropy = 4;
    return map;
  }, [project, index]);
  useEffect(() => () => texture.dispose(), [texture]);
  return <mesh position={[plaqueSide(index) * 4.56, 1.8, .1]} onClick={event => { event.stopPropagation(); open(); }}>
    <planeGeometry args={[2.95, 3.23]} />
    <meshBasicMaterial map={texture} transparent depthWrite={false} toneMapped={false} />
  </mesh>;
}

function Display({ evening, project, index, wallPlayback, active, hovered, onHover, onSelect, reduced }: { evening:boolean; project: Project; index: number; wallPlayback: boolean; active: boolean; hovered: boolean; onHover: (index: number | null) => void; onSelect: (index: number) => void; reduced: boolean }) {
  const { x, z, side } = positionFor(index);
  const poster = useMemo(() => makePoster(project, index), [project, index]);
  const [videoReady, setVideoReady] = useState(false);
  const videoRef = useRef<HTMLVideoElement | null>(null);
  const videoTexture = useMemo(() => {
    if (!videoReady || !videoRef.current) return null;
    const texture = new THREE.VideoTexture(videoRef.current);
    texture.colorSpace = THREE.SRGBColorSpace;
    return texture;
  }, [videoReady]);
  useEffect(() => {
    if (!project.demoVideo) return;
    const image = new Image();
    image.onload = () => {
      const canvas = poster.texture.image as HTMLCanvasElement;
      canvas.getContext("2d")?.drawImage(image, 0, 0, canvas.width, canvas.height);
      poster.texture.needsUpdate = true;
    };
    image.src = `/exhibits/${project.slug}.jpg`;
    return () => { image.onload = null; };
  }, [poster, project]);
  const lastPaint = useRef(0);
  const lastMediaCheck = useRef(0);
  const projected = useMemo(() => new THREE.Vector3(), []);
  const worldCenter = useMemo(()=>new THREE.Vector3(...displayMounts[index].position as [number,number,number]).applyMatrix4(houseMatrix),[index]);
  const loadRequested = useRef(false);
  const [burst, setBurst] = useState(0);
  useEffect(() => {
    if (!project.demoVideo) return;
    loadRequested.current = false;
    const video = document.createElement("video"); videoRef.current = video;
    video.src = project.demoVideo; video.muted = true; video.loop = true; video.playsInline = true; video.preload = "none";
    video.addEventListener("loadeddata", () => setVideoReady(true));
    video.addEventListener("error", () => setVideoReady(false));
    return () => { video.pause(); video.removeAttribute("src"); video.load(); videoRef.current = null; };
  }, [project]);
  useFrame(({ clock, camera }) => {
    const now = clock.elapsedTime * 1000;
    const nearby = worldCenter.distanceTo(camera.position) < 10*site.scale;
    const video = videoRef.current;
    if (video && now - lastMediaCheck.current > 200) {
      lastMediaCheck.current = now;
      projected.copy(worldCenter).project(camera);
      const visible = nearby && Math.abs(projected.x) < 1 && Math.abs(projected.y) < 1 && Math.abs(projected.z) < 1;
      const play = wallPlayback && visible && !reduced && !document.hidden;
      if (play && !loadRequested.current) { video.preload = "auto"; video.load(); loadRequested.current = true; }
      if (videoReady && play) { if (video.paused) void video.play().catch(() => {}); }
      else if (!video.paused) video.pause();
    }
    if (!project.demoVideo && !reduced && nearby && now - lastPaint.current > (active || hovered ? 140 : 400)) { poster.paint(now); poster.texture.needsUpdate = true; lastPaint.current = now; }
  });
  useEffect(() => () => poster.texture.dispose(), [poster]);
  useEffect(() => () => videoTexture?.dispose(), [videoTexture]);
  const onPointerOver = (event: ThreeEvent<PointerEvent>) => { event.stopPropagation(); onHover(index); setBurst(v => v + 1); document.body.style.cursor = "pointer"; };
  const onPointerOut = () => { onHover(null); document.body.style.cursor = ""; };
  const mount = displayMounts[index];
  const scale = mount.width / 5.46;
  return <group position={[x, mount.position[1] - 1.8 * scale, z]} rotation={[0, mount.rotation, 0]} scale={scale}>
    <mesh position={[0, 1.8, 0.03]} onClick={event => { event.stopPropagation(); onSelect(index); }} onPointerOver={onPointerOver} onPointerOut={onPointerOut}>
      <planeGeometry args={[5.46, 3.08]} /><meshBasicMaterial map={videoReady && videoTexture && !reduced ? videoTexture : poster.texture} toneMapped={false} />
    </mesh>
    <WallPlaque project={project} index={index} open={() => onSelect(index)} />
    <FrameGlow evening={evening} active={hovered || active} reduced={reduced} />
    {!reduced && hovered && <HoverParticles key={burst} />}
  </group>;
}

function FrameGlow({ evening, active, reduced }: { evening:boolean; active: boolean; reduced: boolean }) {
  const material = useRef<THREE.MeshBasicMaterial>(null);
  const map = useMemo(() => {
    const canvas = document.createElement("canvas"); canvas.width = 512; canvas.height = 320;
    const ctx = canvas.getContext("2d")!;
    const wash = ctx.createRadialGradient(256,42,4,256,42,190);
    wash.addColorStop(0,"#ffda9e30");
    wash.addColorStop(1,"#ffda9e00");
    ctx.save();
    ctx.scale(1,.62);
    ctx.fillStyle=wash;
    ctx.fillRect(0,0,512,320);
    ctx.restore();
    ctx.shadowColor = "#f7e7bd"; ctx.shadowBlur = 24; ctx.strokeStyle = "#fff2cf"; ctx.lineWidth = 5;
    ctx.strokeRect(33, 28, 446, 264);
    ctx.shadowBlur = 0; ctx.clearRect(40, 35, 432, 250);
    const texture = new THREE.CanvasTexture(canvas); texture.colorSpace = THREE.SRGBColorSpace; return texture;
  }, []);
  useEffect(() => () => map.dispose(), [map]);
  useFrame((_, delta) => { if (material.current) material.current.opacity = THREE.MathUtils.lerp(material.current.opacity, active ? 0.95 : evening ? 0.53 : 0.12, reduced ? 1 : 1 - Math.exp(-delta * 8)); });
  return <mesh position={[0, 1.8, 0.13]} raycast={() => {}}><planeGeometry args={[6.6, 4.1]} /><meshBasicMaterial ref={material} map={map} transparent opacity={0.12} depthWrite={false} toneMapped={false} /></mesh>;
}

function HoverParticles() {
  const points = useRef<THREE.Points>(null);
  const positions = useMemo(() => { const array = new Float32Array(48 * 3); for (let i = 0; i < 48; i++) { array[i * 3] = (Math.random() - 0.5) * 5.5; array[i * 3 + 1] = Math.random() * 3.1 + 0.2; array[i * 3 + 2] = 0.16 + Math.random() * 0.3; } return array; }, []);
  useFrame((_, delta) => { if (!points.current) return; const attr = points.current.geometry.attributes.position as THREE.BufferAttribute; for (let i = 0; i < 48; i++) { let y = attr.getY(i) + delta * 0.18; if (y > 3.48) y = 0.15; attr.setY(i, y); } attr.needsUpdate = true; });
  return <points ref={points}><bufferGeometry><bufferAttribute attach="attributes-position" args={[positions, 3]} /></bufferGeometry><pointsMaterial color="#e3c793" size={0.035} transparent opacity={0.52} sizeAttenuation depthWrite={false} /></points>;
}

function FloorPoint({ index, onClick }: { index: number; onClick: (index: number) => void }) {
  const viewpoint = focusPose(index).position;
  if (index % 2 !== 0) return null;
  return <group position={[viewpoint.x, 0.015, viewpoint.z]} onClick={event => { event.stopPropagation(); onClick(index); }} onPointerOver={() => { document.body.style.cursor = "pointer"; }} onPointerOut={() => { document.body.style.cursor = ""; }}>
    <mesh rotation={[-Math.PI / 2, 0, 0]}><ringGeometry args={[0.23, 0.27, 32]} /><meshBasicMaterial color={sand} transparent opacity={0.68} /></mesh>
    <mesh rotation={[-Math.PI / 2, 0, 0]}><circleGeometry args={[0.08, 24]} /><meshBasicMaterial color="#e9d2a4" /></mesh>
  </group>;
}

function GalleryCamera({ progress, mode, selected, explorePose, reduced, introDone, onIntroDone, mobileMove }: { progress: React.RefObject<number>; mode: Mode; selected: number | null; explorePose: React.MutableRefObject<Pose>; reduced: boolean; introDone: boolean; onIntroDone: () => void; mobileMove: React.MutableRefObject<{ forward: number; side: number }> }) {
  const { camera: worldCamera, gl, size } = useThree();
  // Keep the original rail, drag and furniture collision math in house metres.
  const camera = useMemo(() => new THREE.PerspectiveCamera(), []);
  const rotation = useMemo(() => new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(0,1,0),site.yaw),[]);
  useFrame(()=>{
    worldCamera.position.copy(camera.position).applyMatrix4(houseMatrix);
    worldCamera.quaternion.copy(rotation).multiply(camera.quaternion);
    worldCamera.updateMatrixWorld();
  },-2);
  const aspect = size.width / size.height;
  const desired = useRef<Pose>({ position: START.clone(), target: DOOR_LOOK.clone() });
  const direction = useRef(new THREE.Vector3(0, 0, -1));
  const keys = useRef(new Set<string>());
  const drag = useRef<{ x: number; y: number } | null>(null);
  const target = useRef(DOOR_LOOK.clone());
  const introElapsed = useRef(0);
  const lastScroll = useRef(-1);
  const previousMode = useRef<Mode>("intro");
  const flight = useRef<{ path: THREE.CurvePath<THREE.Vector3>; elapsed: number; duration: number; initialTarget: THREE.Vector3 } | null>(null);
  const lookMatrix = useMemo(() => new THREE.Matrix4(), []);
  const lookRotation = useMemo(() => new THREE.Quaternion(), []);
  const stops = useMemo(() => tour.map(stop => stopPose(stop,aspect)),[aspect]);
  const rails = useMemo(() => stops.slice(1).map((stop,i) =>
    makeTourRail(houseCameraPath(stops[i].position,stop.position),stops[i],stop,i===0)),[stops]);
  const displayed = useRef(progress.current);
  const manual = useRef(false);
  const returnOffset = useMemo(() => new THREE.Vector3(),[]);
  const returnRotation = useMemo(() => new THREE.Quaternion(),[]);
  const neutral = useMemo(() => new THREE.Quaternion(),[]);
  const release = useRef(1);
  useEffect(() => { camera.position.copy(START); camera.lookAt(DOOR_LOOK); }, [camera]);
  useEffect(() => {
    const down = (event: KeyboardEvent) => { if (document.querySelector("dialog[open]") || (event.target as HTMLElement)?.closest("button,a,input,textarea,select,dialog")) return; keys.current.add(event.key.toLowerCase()); if (["arrowup", "arrowdown", "arrowleft", "arrowright"].includes(event.key.toLowerCase())) event.preventDefault(); };
    const up = (event: KeyboardEvent) => keys.current.delete(event.key.toLowerCase());
    window.addEventListener("keydown", down); window.addEventListener("keyup", up);
    return () => { window.removeEventListener("keydown", down); window.removeEventListener("keyup", up); };
  }, []);
  useEffect(() => {
    const element = gl.domElement;
    const down = (event: PointerEvent) => { if (mode !== "explore" || event.pointerType === "touch") return; manual.current = true; flight.current = null; desired.current.position.copy(camera.position); desired.current.target.copy(target.current); drag.current = { x: event.clientX, y: event.clientY }; element.setPointerCapture(event.pointerId); };
    const move = (event: PointerEvent) => { if (!drag.current || mode !== "explore") return; const dx = event.clientX - drag.current.x, dy = event.clientY - drag.current.y; drag.current = { x: event.clientX, y: event.clientY }; const euler = new THREE.Euler().setFromQuaternion(camera.quaternion, "YXZ"); euler.y -= dx * 0.0025; euler.x = THREE.MathUtils.clamp(euler.x - dy * 0.002, -0.35, 0.35); direction.current.set(0, 0, -1).applyEuler(euler); desired.current.target.copy(desired.current.position).add(direction.current.clone().multiplyScalar(5)); };
    const end = () => { drag.current = null; };
    element.addEventListener("pointerdown", down); element.addEventListener("pointermove", move); element.addEventListener("pointerup", end); element.addEventListener("pointercancel", end);
    return () => { element.removeEventListener("pointerdown", down); element.removeEventListener("pointermove", move); element.removeEventListener("pointerup", end); element.removeEventListener("pointercancel", end); };
  }, [gl, camera, mode]);
  useEffect(() => {
    if (mode === "focus" && selected !== null) {
      if (previousMode.current !== "focus") explorePose.current = { position: camera.position.clone(), target: target.current.clone() };
      desired.current = focusPose(selected, aspect);
    } else if (mode === "explore" && previousMode.current === "explore") {
      lastScroll.current = -1;
      flight.current = null;
      return;
    } else if (mode === "explore") {
      desired.current = { position: explorePose.current.position.clone(), target: explorePose.current.target.clone() };
      direction.current.copy(desired.current.target).sub(desired.current.position).normalize();
    }
    if (mode === "focus" || (mode === "explore" && previousMode.current === "focus")) {
      const path = houseCameraPath(camera.position, desired.current.position);
      flight.current = { path, elapsed: 0, duration: Math.max(1.3, path.getLength() / 7 + 0.8), initialTarget: target.current.clone() };
      if (mode === "explore") {
        lastScroll.current = displayed.current = progress.current;
      }
    }
    if (previousMode.current === "intro") lastScroll.current = -1;
    previousMode.current = mode;
  }, [mode, selected, explorePose, camera, aspect]);
  useFrame((_, delta) => {
    const dt = Math.min(delta, 0.05);
    if (mode === "intro" && !introDone) {
      introElapsed.current += dt;
      const t = reduced ? 1 : THREE.MathUtils.smoothstep(introElapsed.current / 2.8, 0, 1);
      desired.current.position.lerpVectors(START, INTRO, t); desired.current.target.copy(DOOR_LOOK);
      if (t >= 1 || progress.current > .001) onIntroDone();
    }
    if (mode === "explore") {
      const goal = progress.current;
      const inputChanged = lastScroll.current !== goal;
      const resume = inputChanged && (manual.current || flight.current !== null);
      if (inputChanged) {
        lastScroll.current = goal;
        flight.current = null;
        manual.current = false;
      }
      const distance = goal-displayed.current;
      if (!manual.current && !flight.current && (inputChanged || distance!==0 || release.current<1)) {
        // A short, non-overshooting response smooths wheel notches using elapsed
        // time. Native wheel, scrollbar and touch input remain interruptible.
        const snap = reduced || Math.abs(distance)<.0001;
        displayed.current = snap ? goal : THREE.MathUtils.damp(displayed.current,goal,12,Math.min(delta,.08));
        const index = Math.min(Math.floor(displayed.current),rails.length-1);
        rails[index].sample(displayed.current-index,desired.current.position,direction.current);
        desired.current.target.copy(desired.current.position).addScaledVector(direction.current,5.4);
        lookMatrix.lookAt(desired.current.position,desired.current.target,camera.up);
        lookRotation.setFromRotationMatrix(lookMatrix);
        if (resume) {
          returnOffset.subVectors(camera.position,desired.current.position);
          returnRotation.copy(lookRotation).invert().multiply(camera.quaternion);
          release.current = 0;
        }
        release.current = reduced ? 1 : Math.min(1,release.current+delta/.45);
        const blend = cameraEase(release.current);
        camera.position.copy(desired.current.position).addScaledVector(returnOffset,1-blend);
        camera.quaternion.copy(lookRotation).multiply(neutral.identity().slerp(returnRotation,1-blend));
        camera.getWorldDirection(direction.current);
        target.current.copy(camera.position).addScaledVector(direction.current,5.4);
        desired.current.position.copy(camera.position);
        desired.current.target.copy(target.current);
      }
      const forward = Number(keys.current.has("w") || keys.current.has("arrowup")) - Number(keys.current.has("s") || keys.current.has("arrowdown")) + mobileMove.current.forward;
      const side = Number(keys.current.has("d") || keys.current.has("arrowright")) - Number(keys.current.has("a") || keys.current.has("arrowleft")) + mobileMove.current.side;
      if (forward || side) {
        manual.current = true;
        flight.current = null;
        const travel = desired.current.target.clone().sub(desired.current.position); travel.y = 0; travel.normalize();
        const right = new THREE.Vector3(-travel.z, 0, travel.x);
        const step = travel.multiplyScalar(forward).addScaledVector(right, side).normalize().multiplyScalar(dt * 4.2);
        const candidate = desired.current.position.clone().add(step);
        if (safeHousePosition(candidate.x, candidate.z)) desired.current.position.copy(candidate);
        desired.current.target.copy(desired.current.position).add(direction.current.clone().multiplyScalar(5));
      }
    }
    const alpha = reduced ? 1 : 1 - Math.exp(-dt * (mode === "focus" ? 3.5 : 2.8));
    const transition = flight.current;
    if (transition) {
      transition.elapsed += dt;
      const progress = reduced ? 1 : Math.min(1, transition.elapsed / transition.duration);
      const eased = cameraEase(progress);
      camera.position.copy(transition.path.getPointAt(eased));
      const finalLook = desired.current.target;
      // Lead the turn while travelling, then settle gently on the chosen portrait.
      const ahead = transition.path.getPointAt(Math.min(1, eased + 0.045));
      const gaze = ahead.clone().sub(camera.position);
      if (gaze.lengthSq() > 0.001) gaze.normalize().multiplyScalar(4).add(camera.position);
      else gaze.copy(finalLook);
      const arrival = THREE.MathUtils.smoothstep(progress, 0.6, 1);
      gaze.lerp(finalLook, arrival);
      gaze.lerp(transition.initialTarget, 1 - THREE.MathUtils.smoothstep(progress, 0, 0.22));
      target.current.lerp(gaze, reduced ? 1 : 1 - Math.exp(-dt * 5));
      if (progress === 1) { flight.current = null; target.current.copy(finalLook); }
    } else {
      camera.position.lerp(desired.current.position, alpha);
      target.current.lerp(desired.current.target, alpha);
    }
    lookMatrix.lookAt(camera.position, target.current, camera.up);
    lookRotation.setFromRotationMatrix(lookMatrix);
    camera.quaternion.slerp(lookRotation, reduced ? 1 : 1 - Math.exp(-dt * 7));
  },-3);
  return null;
}

function OpeningFrame({ onReady }: { onReady: () => void }) {
  const frames = useRef(0);
  useFrame(() => {
    if (++frames.current === 2) onReady();
  });
  return null;
}

function Scene({ valley, host, enter, failed, progress, ready, onReady, mode, selected, hovered, setHovered, select, explorePose, reduced, introDone, onIntroDone, mobileMove }: { valley:boolean; host:React.RefObject<HTMLDivElement | null>; enter:(atDoor:boolean)=>void; failed:()=>void; progress: React.RefObject<number>; ready: boolean; onReady: () => void; mode: Mode; selected: number | null; hovered: number | null; setHovered: (value: number | null) => void; select: (value: number) => void; explorePose: React.MutableRefObject<Pose>; reduced: boolean; introDone: boolean; onIntroDone: () => void; mobileMove: React.MutableRefObject<{ forward: number; side: number }> }) {
  const {scene,gl,camera,setDpr}=useThree();
  const alpine=useRef<Awaited<ReturnType<typeof start>>>(null);
  const [outsideReady,setOutsideReady] = useState(false);
  const [evening,setEvening]=useState(false);
  const blend=useRef(0);
  useEffect(()=>{
    const controller=new AbortController();
    const {signal}=controller;
    // Wait for the host ref and skip React's development-only discarded mount.
    const frame=requestAnimationFrame(()=>{
      start({parent:scene,renderer:gl,camera,host:host.current,setDpr,enter,signal})
        .then(runtime=>{if(!signal.aborted)alpine.current=runtime;})
        .catch(error=>{if(!signal.aborted){console.error(error);failed();}});
    });
    return ()=>{cancelAnimationFrame(frame);controller.abort();alpine.current=null;};
  },[scene,gl,camera,setDpr,host,enter,failed]);
  const drawn=useRef(0);
  useFrame((_,dt)=>{
    if(!alpine.current)return;
    blend.current=reduced?+evening:THREE.MathUtils.damp(blend.current,+evening,5,dt);
    alpine.current.draw(dt,valley,blend.current);
    if(++drawn.current===2)setOutsideReady(true);
  },-1);
  const [insideReady,setInsideReady] = useState(false);
  useEffect(() => { if (outsideReady && insideReady) onReady(); },[outsideReady,insideReady,onReady]);

  const [projecting,setProjecting]=useState(false);
  useEffect(()=>{if(valley || mode!=="explore")setProjecting(false);},[mode,valley]);

  return <>
    <group name="Portfolio house" matrix={houseMatrix} matrixAutoUpdate={false}>
    {!valley && <ambientLight intensity={evening ? .14 : .47} color="#fff7ed"/>}
    <Suspense fallback={null}><HouseObjects enabled={ready && !valley && mode==="explore"} reduced={reduced} evening={evening} setEvening={setEvening} projecting={projecting} setProjecting={setProjecting}/></Suspense>
    <GardenHall />
    <Suspense fallback={null}><GardenTerrace enabled={!valley && mode==="explore"} reduced={reduced}/></Suspense>
    <Suspense fallback={null}><GalleryArchitecture inside={!valley} /><DecorativePhotos /><Cabinetry select={select} reduced={reduced} enabled={!valley && mode === "explore"}/>{!insideReady && <OpeningFrame onReady={()=>setInsideReady(true)}/>}</Suspense>
    {WORK.map((project, index) => <Display evening={evening} wallPlayback={!valley && mode !== "focus" && !(projecting && project.slug==="movie-booking-system")} key={project.slug} project={project} index={index} active={selected === index} hovered={hovered === index} onHover={setHovered} onSelect={select} reduced={reduced} />)}
    {WORK.map((project, index) => <FloorPoint key={project.slug} index={index} onClick={select} />)}
    </group>
    {ready && !valley && <GalleryCamera progress={progress} mode={mode} selected={selected} explorePose={explorePose} reduced={reduced} introDone={introDone} onIntroDone={onIntroDone} mobileMove={mobileMove} />}
  </>;
}

export default function Gallery() {
  const host=useRef<HTMLDivElement>(null);
  const [valley,setValley]=useState(true);
  const [failed,setFailed]=useState(false);
  const fail=useCallback(()=>setFailed(true),[]);
  const enter=useCallback((atDoor:boolean)=>{
    window.scrollTo({top:0,behavior:"instant"});
    setValley(false);
    if(atDoor) document.querySelector("[data-stop=entry]")?.scrollIntoView({behavior:"instant"});
    setMode("explore");
    setIntroDone(true);
  },[]);
  const [ready, setReady] = useState(false);
  const reveal = useCallback(() => setReady(true), []);
  useEffect(() => {
    if (ready && !valley) return;
    const previous = document.documentElement.style.overflow;
    document.documentElement.style.overflow = "hidden";
    return () => { document.documentElement.style.overflow = previous; };
  }, [ready,valley]);
  const reduced = useReducedMotion();
  const [mode, setMode] = useState<Mode>("intro");
  const [introDone, setIntroDone] = useState(false);
  const [selected, setSelected] = useState<number | null>(null);
  const [hovered, setHovered] = useState<number | null>(null);

  const {track,position,chapter} = useTourPosition();
  const explorePose = useRef<Pose>({ position: INTRO.clone(), target: DOOR_LOOK.clone() });
  const mobileMove = useRef({ forward: 0, side: 0 });
  const opener = useRef<HTMLElement | null>(null);
  const select = useCallback((index: number) => {
    if (selected === null) opener.current = document.activeElement as HTMLElement;
    setIntroDone(true);
    setSelected(index);
    setMode("focus");
  }, [selected]);
  const back = useCallback(() => { setSelected(null); setMode("explore"); requestAnimationFrame(() => opener.current?.focus({ preventScroll: true })); }, []);
  const skip = useCallback(() => { setIntroDone(true); explorePose.current = { position: INTRO.clone(), target: DOOR_LOOK.clone() }; setMode("explore"); }, []);
  useEffect(() => { if (introDone && mode === "intro") setMode("explore"); }, [introDone, mode]);


  useEffect(() => {
    const key = (event: KeyboardEvent) => {
      if (document.querySelector("dialog[open]")) return;
      if (event.key === "Escape" && mode === "focus") back();
      if (mode === "focus" && selected !== null && event.key === "ArrowRight") select(adjacentExhibit(selected,1));
      if (mode === "focus" && selected !== null && event.key === "ArrowLeft") select(adjacentExhibit(selected,-1));
    };
    window.addEventListener("keydown", key); return () => window.removeEventListener("keydown", key);
  }, [mode, selected, back, select]);
  useEffect(() => {
    if (mode !== "focus") return;
    const previous = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => { document.body.style.overflow = previous; };
  }, [mode]);
  const stop = tour[chapter];
  const guideIndex = selected ?? (stop.kind==="project" ? stop.id : null);
  function stepProject(delta: 1 | -1) {
    if (selected !== null) return select(adjacentExhibit(selected,delta));
    const next = Math.max(0,Math.min(tour.length-1,chapter+delta));
    setIntroDone(true);
    track.current?.children[next]?.scrollIntoView({behavior:reduced ? "instant" : "smooth"});
  }
  const current = selected === null ? null : WORK[selected];
  return <main className={styles.gallery}>
    <div ref={host} hidden={!ready || !valley} aria-label="Alpine valley" />
    <Canvas className={styles.canvas} flat shadows="soft" camera={{ position:[0,22,5], fov:46, near:.052, far:3000 }} gl={{ powerPreference:"high-performance",antialias:true,alpha:false }}>
      <Scene valley={valley} host={host} enter={enter} failed={fail} progress={position} ready={ready} onReady={reveal} mode={mode} selected={selected} hovered={hovered} setHovered={setHovered} select={select} explorePose={explorePose} reduced={reduced} introDone={introDone} onIntroDone={() => setIntroDone(true)} mobileMove={mobileMove} />
    </Canvas>
    {!ready && <div className={styles.entryLoader} role="status"><span>The Creative House</span><strong>{failed?"The valley could not load":"Preparing the valley and gallery"}</strong>{failed?<button onClick={()=>location.reload()}>Retry</button>:<i aria-hidden="true" />}<Link href="/projects">All projects ↗</Link></div>}
    <div hidden={valley} className={styles.grain} aria-hidden="true" />
    <div ref={track} inert={valley || !ready || mode==="focus"} className={styles.storyTrack} aria-label="The story behind the work" style={{ visibility: valley || !ready || mode === "focus" ? "hidden" : "visible" }}>
      {tour.map((stop,chapterIndex) => {
        const number = String(chapterIndex+1).padStart(2,"0");
        if (stop.kind === "courtyard") return <section key={stop.kind} data-stop={stop.kind} className={styles.storyChapter}><div><span className={styles.kicker}>{number} / ASA SHIJIL · ALPENGLOW</span><h1>Projects<br /><em>I’ve built.</em></h1><p>I’m Asa Shijil. I build software for field teams, machine learning workflows, and interactive worlds.</p><div className={styles.featured}>{entranceCards.map(card => (
        <Link key={card.slug} href={card.href} target={card.href.startsWith("https:") ? "_blank" : undefined} rel="noopener noreferrer">
          <span className={styles.preview}><img src={card.image} className={card.logo ? styles.projectLogo : undefined} alt="" /></span>
          <strong>{card.title}</strong><small>{card.caption} ↗</small>
        </Link>
      ))}</div><div className={styles.entryChoices}><button onClick={()=>{setIntroDone(true); document.querySelector("[data-stop=entry]")?.scrollIntoView({behavior: reduced ? "instant" : "smooth"});}}>Enter the house ↓</button><Link href="/projects">Browse projects ↗</Link></div></div><span className={styles.chapterNumber}>{number}</span></section>;
        if (stop.kind === "project") {
          const index = stop.id, project = WORK[index];
          return <section key={project.slug} data-stop="project" data-project-index={index} className={`${styles.storyChapter} ${styles.wallChapter}`}><div><span className={styles.kicker}>{number} / {roomFor(index).name}</span><h2>{project.title}</h2><p>{project.outcome}</p><span className={styles.storyTags}>{project.tags.slice(0,3).join(" / ")}</span><button aria-label={`Open project: ${project.title}`} onClick={()=>select(index)}>Open project ↗</button></div><span className={styles.chapterNumber}>{number}</span></section>;
        }
        if (stop.kind === "entry") return <section key={stop.kind} data-stop={stop.kind} className={styles.storyChapter}><div><span className={styles.kicker}>{number} / THE GARDEN ROOM</span><h2>Inside the house.</h2><p>The first display is Kandakalankavu, a website for a Kerala temple. Select its display to see the work up close.</p></div></section>;
        if (stop.kind === "hall") return <section key={stop.kind} data-stop={stop.kind} className={styles.storyChapter}><div><span className={styles.kicker}>{number} / THE GLASS GARDEN HALL</span><h2>A view of the Alps.</h2><p>Take a moment by the glass before heading back to the studio for Movie Wishlist.</p></div></section>;
        return <section key={stop.kind} data-stop={stop.kind} className={styles.storyChapter}><div><span className={styles.kicker}>{number} / THE LIVING ROOM</span><h2>Your idea.<br /><em>Our next chapter.</em></h2><p>Have a product in mind, a problem to solve, or something worth building? Let’s talk.</p><a href="mailto:shijilkt27@gmail.com">Start a conversation ↗</a><a className={styles.contactPhone} href="tel:+919061444017">+91 90614 44017</a></div></section>;
      })}
    </div>
    {ready && !valley && <>
    <header className={styles.topbar}><Link className={styles.brand} href="/Nwisland">SHIJIL<span>.DEV</span></Link><span className={styles.index}>{stop.kind==="project" ? roomFor(stop.id).name : ({courtyard:"The project house",entry:"The garden room",hall:"The glass garden hall",contact:"The living room"})[stop.kind]} · {String(chapter+1).padStart(2,"0")} / {tour.length}</span><div className={styles.destinations}><button className={styles.exit} onClick={()=>{setSelected(null);setMode("explore");setValley(true);window.scrollTo({top:0,behavior:"instant"});}}>Valley ↗</button><Link className={styles.exit} href="/Nwisland">Island ↗</Link></div></header>
    {mode === "intro" && <section className={styles.welcome} aria-label="Gallery introduction"><span className={styles.kicker}>WELCOME TO THE EXHIBITION</span><h1>Ideas made<br /><em>tangible.</em></h1><p>Explore projects I’ve built. Scroll through the house, then select a wall display to open its project.</p><button onClick={skip}>Guided tour <span>↗</span></button><Link className={styles.skip} href="/projects">Browse projects ↗</Link></section>}
    {mode === "explore" && <>
      <div className={styles.exploreInfo}><span className={styles.kicker}>SELECTED WORK · {String(WORK.length).padStart(2, "0")} EXHIBITS</span><h1>Explore the work.</h1><p>Choose a display or use the project guide.</p></div>
      <div className={styles.hints}><span>W A S D / ARROWS · MOVE</span><span>DRAG · LOOK AROUND</span><span>SELECT A SCREEN · FOCUS</span></div>
      <div className={styles.mobileControls}><div><button aria-label="Move forward" onPointerDown={() => mobileMove.current.forward = 1} onPointerUp={() => mobileMove.current.forward = 0} onPointerLeave={() => mobileMove.current.forward = 0}>↑</button><button aria-label="Move backward" onPointerDown={() => mobileMove.current.forward = -1} onPointerUp={() => mobileMove.current.forward = 0} onPointerLeave={() => mobileMove.current.forward = 0}>↓</button></div><div><button aria-label="Move left" onPointerDown={() => mobileMove.current.side = -1} onPointerUp={() => mobileMove.current.side = 0} onPointerLeave={() => mobileMove.current.side = 0}>←</button><button aria-label="Move right" onPointerDown={() => mobileMove.current.side = 1} onPointerUp={() => mobileMove.current.side = 0} onPointerLeave={() => mobileMove.current.side = 0}>→</button></div></div>
    </>}
    {mode === "focus" && current && selected !== null && <section className={styles.focus} aria-label={`${current.title} project details`}><button autoFocus className={styles.back} onClick={back}>← Back to gallery</button><div className={styles.focusCard}><span className={styles.kicker}>EXHIBIT {exhibitNumber(selected)} / {String(WORK.length).padStart(2, "0")}</span><h1>{current.title}</h1><p className={styles.role}>{current.role}</p>{current.demoVideo && <video className={styles.focusVideo} key={current.slug} src={current.demoVideo} poster={`/exhibits/${current.slug}.jpg`} autoPlay={!reduced} muted loop playsInline controls />}<p className={styles.description}>{current.description}</p><p className={styles.outcome}>{current.outcome}</p><h2>Inside the project</h2><ul>{current.highlights.map(item => <li key={item}>{item}</li>)}</ul><div className={styles.tags}>{current.tags.map(tag => <span key={tag}>{tag}</span>)}</div><div className={styles.links}><Link href={`/projects/${current.slug}`}>Read case study ↗</Link>{current.link && <a href={current.link} target="_blank" rel="noopener noreferrer">Live project ↗</a>}{current.sourceLink && <a href={current.sourceLink} target="_blank" rel="noopener noreferrer">Source ↗</a>}</div></div></section>}
    <nav className={styles.navigator} aria-label="Project navigator"><button className={styles.previous} aria-label={current ? "Previous project" : "Previous chapter"} disabled={!current && chapter===0} onClick={() => stepProject(-1)}>← <span>Previous</span></button><ExhibitGuide current={guideIndex} select={select}/><button aria-label={current ? "Next project" : "Next chapter"} disabled={!current && chapter===tour.length-1} onClick={() => stepProject(1)}><span>Next</span> →</button></nav>
    </>}
  </main>;
}
