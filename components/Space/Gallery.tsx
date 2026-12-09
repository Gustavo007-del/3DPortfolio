"use client";

import { Fragment, Suspense, useCallback, useEffect, useMemo, useRef, useState } from "react";
import Link from "next/link";
import { Canvas, ThreeEvent, useFrame, useThree } from "@react-three/fiber";
import { Environment } from "@react-three/drei";
import * as THREE from "three";
import { projects, type Project } from "@/lib/portfolioData";
import styles from "./Gallery.module.css";
import ExhibitGuide from "./ExhibitGuide";
import GardenTerrace, { terraceDoor } from "./GardenTerrace";
import GardenHall from "./GardenHall";
import GalleryArchitecture from "./GalleryArchitecture";
import { HouseObjects } from "./HouseObjects";
import Cabinetry from "./Cabinetry";
import DecorativePhotos from "./DecorativePhotos";
import { houseCameraPath, cameraEase } from "./cameraPath";
import displayMounts from "@/public/models/house-gallery/mounts.json";
import { ROOMS, roomFor, safeHousePosition } from "./houseLayout";

const WORK = projects;
const entranceCards = ["kandakalankavu", "3d-island-portfolio", "texfix-mobile-app"].map(slug => {
  const project = projects.find(item => item.slug === slug)!;
  return { slug, title: project.title, href: project.link!, caption: project.category ?? "Temple website" };
}).concat({
  slug: "solar-care",
  title: "Solar Care",
  href: "https://play.google.com/store/apps/details?id=com.solarcare.app&pcampaignid=web_share",
  caption: "Android app",
});
const HALL_END = -Math.max(20, Math.ceil(WORK.length / 2) * 7 + 5);
const START = new THREE.Vector3(3.4, 2.65, 0.8);
const INTRO = new THREE.Vector3(2.6, 2.65, 3.1);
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

function ExhibitionArchitecture({ quality, evening, reduced }: { quality: boolean; evening:boolean; reduced:boolean }) {
  const sun = useRef<THREE.DirectionalLight>(null);
  const fill = useRef<THREE.AmbientLight>(null);
  const sky = useRef<THREE.HemisphereLight>(null);
  const daylight = useMemo(()=>new THREE.Color("#fff1db"),[]);
  const tungsten = useMemo(()=>new THREE.Color("#ffb77a"),[]);
  const blend = useRef(0);
  const priorGeometryCount = useRef(-1);
  useFrame(({gl},dt) => {
    blend.current = reduced ? +evening : THREE.MathUtils.damp(blend.current,+evening,5,dt);
    if (sun.current) {sun.current.intensity=2.3-1.55*blend.current;sun.current.color.lerpColors(daylight,tungsten,blend.current);}
    if(fill.current) fill.current.intensity=.85-.59*blend.current;
    if(sky.current) sky.current.intensity=1.5-1.15*blend.current;
    const count = gl.info.memory.geometries;
    if (sun.current && count !== priorGeometryCount.current) {
      sun.current.shadow.needsUpdate = true;
      priorGeometryCount.current = count;
    }
  });
  return <><color attach="background" args={["#d7d0c4"]} /><ambientLight ref={fill} intensity={.85} color="#fff7ed" /><hemisphereLight ref={sky} args={["#e7f1ff", "#b29b83", 1.5]} /><Environment files="/hdr/qwantani_dusk_2_1k.hdr" environmentIntensity={0.65} /><directionalLight name="Gallery sunlight" ref={sun} position={[8, 12, 9]} intensity={2.3} color="#fff1db" castShadow={quality} shadow-autoUpdate={false} shadow-mapSize={[1024,1024]} shadow-camera-left={-10} shadow-camera-right={36} shadow-camera-top={20} shadow-camera-bottom={-42} shadow-bias={-0.001} /></>;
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
    context.fillStyle = accent; context.font = "500 13px monospace"; context.fillText(`EXHIBIT ${String(index + 1).padStart(2, "0")}  /  LIVE STUDY`, 46, 60);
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
    ctx.fillText(`WORK   /   ${String(index + 1).padStart(2, "0")}`, 124, 63);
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
    const nearby = Math.hypot(camera.position.x - x, camera.position.z - z) < 10;
    const video = videoRef.current;
    if (video && now - lastMediaCheck.current > 200) {
      lastMediaCheck.current = now;
      projected.set(x, displayMounts[index].position[1], z).project(camera);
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

function GalleryCamera({ mode, selected, explorePose, reduced, introDone, onIntroDone, mobileMove }: { mode: Mode; selected: number | null; explorePose: React.MutableRefObject<Pose>; reduced: boolean; introDone: boolean; onIntroDone: () => void; mobileMove: React.MutableRefObject<{ forward: number; side: number }> }) {
  const { camera, gl, size } = useThree();
  const aspect = size.width / size.height;
  const desired = useRef<Pose>({ position: START.clone(), target: new THREE.Vector3(-1, 3.55, 13.8) });
  const direction = useRef(new THREE.Vector3(0, 0, -1));
  const keys = useRef(new Set<string>());
  const drag = useRef<{ x: number; y: number } | null>(null);
  const target = useRef(new THREE.Vector3(-1, 3.55, 13.8));
  const introElapsed = useRef(0);
  const lastScroll = useRef(-1);
  const previousMode = useRef<Mode>("intro");
  const flight = useRef<{ path: THREE.CurvePath<THREE.Vector3>; elapsed: number; duration: number; initialTarget: THREE.Vector3 } | null>(null);
  const scrollPath = useRef<{ index: number; path: THREE.CurvePath<THREE.Vector3> } | null>(null);
  const lookMatrix = useMemo(() => new THREE.Matrix4(), []);
  const lookRotation = useMemo(() => new THREE.Quaternion(), []);
  const scrollPosition = useRef(0);
  useEffect(() => { camera.position.copy(START); camera.lookAt(-1, 3.55, 13.8); }, [camera]);
  useEffect(() => {
    const down = (event: KeyboardEvent) => { if ((event.target as HTMLElement)?.closest("button,a,input,textarea,select,dialog")) return; keys.current.add(event.key.toLowerCase()); if (["arrowup", "arrowdown", "arrowleft", "arrowright", " "].includes(event.key.toLowerCase())) event.preventDefault(); };
    const up = (event: KeyboardEvent) => keys.current.delete(event.key.toLowerCase());
    window.addEventListener("keydown", down); window.addEventListener("keyup", up);
    return () => { window.removeEventListener("keydown", down); window.removeEventListener("keyup", up); };
  }, []);
  useEffect(() => {
    const element = gl.domElement;
    const down = (event: PointerEvent) => { if (mode !== "explore" || event.pointerType === "touch") return; flight.current = null; desired.current.position.copy(camera.position); desired.current.target.copy(target.current); drag.current = { x: event.clientX, y: event.clientY }; element.setPointerCapture(event.pointerId); };
    const move = (event: PointerEvent) => { if (!drag.current || mode !== "explore") return; const dx = event.clientX - drag.current.x, dy = event.clientY - drag.current.y; drag.current = { x: event.clientX, y: event.clientY }; const euler = new THREE.Euler().setFromQuaternion(camera.quaternion, "YXZ"); euler.y -= dx * 0.0025; euler.x = THREE.MathUtils.clamp(euler.x - dy * 0.002, -0.35, 0.35); direction.current.set(0, 0, -1).applyEuler(euler); desired.current.target.copy(desired.current.position).add(direction.current.clone().multiplyScalar(5)); };
    const end = () => { drag.current = null; };
    element.addEventListener("pointerdown", down); element.addEventListener("pointermove", move); element.addEventListener("pointerup", end); element.addEventListener("pointercancel", end);
    return () => { element.removeEventListener("pointerdown", down); element.removeEventListener("pointermove", move); element.removeEventListener("pointerup", end); element.removeEventListener("pointercancel", end); };
  }, [gl, camera, mode]);
  useEffect(() => {
    if (mode === "focus" && selected !== null) {
      if (previousMode.current === "explore") explorePose.current = { position: camera.position.clone(), target: target.current.clone() };
      desired.current = focusPose(selected, aspect);
    } else if (mode === "explore") {
      desired.current = { position: explorePose.current.position.clone(), target: explorePose.current.target.clone() };
      direction.current.copy(desired.current.target).sub(desired.current.position).normalize();
    }
    if (mode !== "intro") {
      const path = houseCameraPath(camera.position, desired.current.position);
      flight.current = { path, elapsed: 0, duration: Math.max(1.3, path.getLength() / 7 + 0.8), initialTarget: target.current.clone() };
      if (mode === "explore") {
        scrollPosition.current = window.scrollY / Math.max(1, window.innerHeight);
        lastScroll.current = scrollPosition.current;
      }
    }
    previousMode.current = mode;
  }, [mode, selected, explorePose, camera, aspect]);
  useFrame((_, delta) => {
    const dt = Math.min(delta, 0.05);
    if (mode === "intro" && !introDone) {
      introElapsed.current += dt;
      const t = reduced ? 1 : THREE.MathUtils.smoothstep(introElapsed.current / 2.8, 0, 1);
      desired.current.position.lerpVectors(START, INTRO, t); desired.current.target.set(-1, 3.55, 13.8);
      if (t >= 1) onIntroDone();
    }
    if (mode === "explore") {
      const rawScroll = Math.min(WORK.length + 3, window.scrollY / Math.max(1, window.innerHeight));
      scrollPosition.current = reduced ? rawScroll : scrollPosition.current + THREE.MathUtils.clamp(rawScroll - scrollPosition.current, -dt * 0.9, dt * 0.9);
      const chapter = scrollPosition.current;
      const scroll = chapter >= 6 ? chapter - 1 : Math.min(chapter, 5);
      if (Math.abs(chapter - lastScroll.current) > 0.001) {
        lastScroll.current = chapter;
        flight.current = null;
        const index = Math.min(WORK.length, Math.floor(scroll));
        const a = index === 0 ? { position: INTRO.clone(), target: new THREE.Vector3(-1, 3.55, 13.8) } : focusPose(index - 1, aspect);
        const b = index >= WORK.length ? a : focusPose(index, aspect);
        const t = THREE.MathUtils.smoothstep(scroll - index, 0.12, 0.88);
        if (scrollPath.current?.index !== index) scrollPath.current = { index, path: houseCameraPath(a.position, b.position) };
        if (a.position.distanceToSquared(b.position) < 0.000001) desired.current.position.copy(a.position);
        else desired.current.position.copy(scrollPath.current.path.getPointAt(t));
        // Opposing portraits face each other. Interpolating their world targets
        // crosses the camera and flips its heading midway through the scroll.
        const from = a.target.clone().sub(a.position).normalize();
        const to = b.target.clone().sub(b.position).normalize();
        const startYaw = Math.atan2(from.x, from.z);
        const turn = Math.atan2(to.x, to.z) - startYaw;
        const yaw = startYaw + Math.atan2(Math.sin(turn), Math.cos(turn)) * t;
        const pitch = THREE.MathUtils.lerp(Math.asin(from.y), Math.asin(to.y), t);
        desired.current.target.set(Math.sin(yaw) * Math.cos(pitch), Math.sin(pitch), Math.cos(yaw) * Math.cos(pitch))
          .multiplyScalar(5.4).add(desired.current.position);
        direction.current.copy(desired.current.target).sub(desired.current.position).normalize();
        if (chapter > 5 && chapter < 7) {
          const entering = chapter <= 6;
          const project = focusPose(entering ? 4 : 5, aspect);
          const t = THREE.MathUtils.smoothstep(entering ? chapter - 5 : 7 - chapter, .05, .86);
          const doorway = new THREE.Vector3(18.2, 2.65, -2.5);
          const inside = new THREE.Vector3(18.2, 2.65, 4);
          if (t < .5) desired.current.position.lerpVectors(project.position, doorway, t * 2);
          else desired.current.position.lerpVectors(doorway, inside, t * 2 - 1);
          desired.current.target.lerpVectors(project.target, new THREE.Vector3(20.5, 2.4, 16), t);
          direction.current.copy(desired.current.target).sub(desired.current.position).normalize();
        }
        if (scroll >= WORK.length) {
          const room = roomFor(WORK.length - 1);
          const end = THREE.MathUtils.smoothstep(scroll - WORK.length, 0, 1);
          const windowView = new THREE.Vector3(room.x + 7.4, 2.65, room.z - 1.1);
          const windowLook = new THREE.Vector3(room.x + 11.5, 3.1, room.z - 5.9);
          desired.current.position.lerpVectors(a.position, windowView, end);
          desired.current.target.lerpVectors(a.target, windowLook, end);
          const exit = THREE.MathUtils.smoothstep(scroll - WORK.length - 1, 0, 1);
          if (exit > 0) {
            const approach = new THREE.Vector3(terraceDoor.x, 2.65, terraceDoor.z + 3.2);
            const terrace = new THREE.Vector3(terraceDoor.x, 1.82, terraceDoor.z - 3.15);
            if (exit < .38) desired.current.position.lerpVectors(windowView, approach, exit / .38);
            else desired.current.position.lerpVectors(approach, terrace, (exit - .38) / .62);
            desired.current.target.lerpVectors(windowLook, new THREE.Vector3(terraceDoor.x - .65, 1.54, terraceDoor.z - 14), THREE.MathUtils.smoothstep(exit, 0, .34));
          }
          direction.current.copy(desired.current.target).sub(desired.current.position).normalize();
        }
      }
      const forward = Number(keys.current.has("w") || keys.current.has("arrowup")) - Number(keys.current.has("s") || keys.current.has("arrowdown")) + mobileMove.current.forward;
      const side = Number(keys.current.has("d") || keys.current.has("arrowright")) - Number(keys.current.has("a") || keys.current.has("arrowleft")) + mobileMove.current.side;
      if (forward || side) {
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
  });
  return null;
}

function OpeningFrame({ onReady }: { onReady: () => void }) {
  const frames = useRef(0);
  useFrame(() => {
    if (++frames.current === 2) onReady();
  });
  return null;
}

function Scene({ ready, onReady, mode, selected, hovered, setHovered, select, explorePose, reduced, introDone, onIntroDone, mobileMove, quality }: { ready: boolean; onReady: () => void; mode: Mode; selected: number | null; hovered: number | null; setHovered: (value: number | null) => void; select: (value: number) => void; explorePose: React.MutableRefObject<Pose>; reduced: boolean; introDone: boolean; onIntroDone: () => void; mobileMove: React.MutableRefObject<{ forward: number; side: number }>; quality: boolean }) {
  const [evening,setEvening]=useState(false);
  const [projecting,setProjecting]=useState(false);
  useEffect(()=>{if(mode!=="explore")setProjecting(false);},[mode]);

  return <>
    <ExhibitionArchitecture quality={quality} evening={evening} reduced={reduced} />
    <Suspense fallback={null}><HouseObjects enabled={ready && mode==="explore"} reduced={reduced} evening={evening} setEvening={setEvening} projecting={projecting} setProjecting={setProjecting}/></Suspense>
    <GardenHall quality={quality} />
    <Suspense fallback={null}><GardenTerrace enabled={mode==="explore"} reduced={reduced} evening={evening} compact={!quality}/></Suspense>
    <Suspense fallback={null}><GalleryArchitecture /><DecorativePhotos /><Cabinetry select={select} reduced={reduced} enabled={mode === "explore"}/>{!ready && <OpeningFrame onReady={onReady}/>}</Suspense>
    {WORK.map((project, index) => <Display evening={evening} wallPlayback={mode !== "focus" && !(projecting && project.slug==="movie-booking-system")} key={project.slug} project={project} index={index} active={selected === index} hovered={hovered === index} onHover={setHovered} onSelect={select} reduced={reduced} />)}
    {WORK.map((project, index) => <FloorPoint key={project.slug} index={index} onClick={select} />)}
    {ready && <GalleryCamera mode={mode} selected={selected} explorePose={explorePose} reduced={reduced} introDone={introDone} onIntroDone={onIntroDone} mobileMove={mobileMove} />}
  </>;
}

export default function Gallery() {
  const [ready, setReady] = useState(false);
  const reveal = useCallback(() => setReady(true), []);
  useEffect(() => {
    if (ready) return;
    const previous = document.documentElement.style.overflow;
    document.documentElement.style.overflow = "hidden";
    return () => { document.documentElement.style.overflow = previous; };
  }, [ready]);
  const reduced = useReducedMotion();
  const [mode, setMode] = useState<Mode>("intro");
  const [introDone, setIntroDone] = useState(false);
  const [selected, setSelected] = useState<number | null>(null);
  const [hovered, setHovered] = useState<number | null>(null);
  const [quality, setQuality] = useState(true);
  const explorePose = useRef<Pose>({ position: INTRO.clone(), target: new THREE.Vector3(-1, 3.55, 13.8) });
  const mobileMove = useRef({ forward: 0, side: 0 });
  const opener = useRef<HTMLElement | null>(null);
  const select = useCallback((index: number) => {
    if (selected === null) opener.current = document.activeElement as HTMLElement;
    setSelected(index);
    setMode("focus");
  }, [selected]);
  const back = useCallback(() => { setSelected(null); setMode("explore"); requestAnimationFrame(() => opener.current?.focus({ preventScroll: true })); }, []);
  const skip = useCallback(() => { setIntroDone(true); explorePose.current = { position: INTRO.clone(), target: new THREE.Vector3(-1, 3.55, 13.8) }; setMode("explore"); }, []);
  useEffect(() => { if (introDone && mode === "intro") setMode("explore"); }, [introDone, mode]);
  useEffect(() => { const query = window.matchMedia("(max-width: 700px), (prefers-reduced-motion: reduce)"); const update = () => setQuality(!query.matches); update(); query.addEventListener("change", update); return () => query.removeEventListener("change", update); }, []);

  useEffect(() => {
    const key = (event: KeyboardEvent) => {
      if (document.querySelector("dialog[open]")) return;
      if (event.key === "Escape" && mode === "focus") back();
      if (mode === "focus" && selected !== null && event.key === "ArrowRight") select((selected + 1) % WORK.length);
      if (mode === "focus" && selected !== null && event.key === "ArrowLeft") select((selected - 1 + WORK.length) % WORK.length);
    };
    window.addEventListener("keydown", key); return () => window.removeEventListener("keydown", key);
  }, [mode, selected, back, select]);
  useEffect(() => {
    if (mode !== "focus") return;
    const previous = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => { document.body.style.overflow = previous; };
  }, [mode]);
  const [chapter, setChapter] = useState(0);
  useEffect(() => {
    if (!ready) return;
    function readChapter() {
      const first = document.querySelector<HTMLElement>("[data-project-index]");
      if (first) setChapter(Math.round(window.scrollY / Math.max(1, first.offsetHeight)));
    }
    readChapter();
    window.addEventListener("scroll", readChapter, { passive: true });
    return () => window.removeEventListener("scroll", readChapter);
  }, [ready]);
  const chapterProject = chapter === 0 || chapter === 6 ? null : chapter - (chapter > 6 ? 2 : 1);
  const guideIndex = selected ?? (chapterProject !== null && chapterProject < WORK.length ? chapterProject : null);
  const current = selected === null ? null : WORK[selected];
  return <main className={styles.gallery}>
    <Canvas className={styles.canvas} dpr={quality ? [1, 1.5] : [1, 1.1]} shadows={quality} camera={{ position: [0, 2.65, 12], fov: 62, near: 0.1, far: 90 }} onCreated={({ gl }) => { gl.outputColorSpace = THREE.SRGBColorSpace; gl.shadowMap.type = THREE.PCFSoftShadowMap; }} gl={{ powerPreference: "high-performance", antialias: quality, toneMapping: THREE.ACESFilmicToneMapping, toneMappingExposure: 1.18 }}>
      <Scene ready={ready} onReady={reveal} mode={mode} selected={selected} hovered={hovered} setHovered={setHovered} select={select} explorePose={explorePose} reduced={reduced} introDone={introDone} onIntroDone={() => setIntroDone(true)} mobileMove={mobileMove} quality={quality} />
    </Canvas>
    {!ready && <div className={styles.entryLoader} role="status"><span>The Creative House</span><strong>Preparing the gallery</strong><i aria-hidden="true" /><Link href="/projects">All projects ↗</Link></div>}
    {ready && <>
    <div className={styles.grain} aria-hidden="true" />
    <div className={styles.storyTrack} aria-label="The story behind the work" style={{ visibility: mode === "focus" ? "hidden" : "visible" }}>
      <section className={styles.storyChapter}><div><span className={styles.kicker}>ASA SHIJIL / THE CREATIVE HOUSE</span><h1>Projects<br /><em>I’ve built.</em></h1><p>I’m Asa Shijil. I build software for field teams, machine learning workflows, and interactive worlds.</p><div className={styles.featured}>{entranceCards.map(card => (
        <Link key={card.slug} href={card.href} target={card.href.startsWith("https:") ? "_blank" : undefined} rel="noopener noreferrer">
          <span className={styles.preview}><img src={`/exhibits/${card.slug}.jpg`} alt="" /></span>
          <strong>{card.title}</strong><small>{card.caption} ↗</small>
        </Link>
      ))}</div><div className={styles.entryChoices}><button onClick={()=>document.querySelector("[data-project-index]")?.scrollIntoView({behavior: reduced ? "instant" : "smooth"})}>Guided tour ↓</button><Link href="/projects">Browse projects ↗</Link></div></div><span className={styles.chapterNumber}>00</span></section>
      {WORK.map((project, index) => <Fragment key={project.slug}><section data-project-index={index} className={`${styles.storyChapter} ${styles.wallChapter}`}><div><span className={styles.kicker}>{String(index + 1).padStart(2, "0")} / {roomFor(index).name}</span><h2>{project.title}</h2><p>{project.outcome}</p><span className={styles.storyTags}>{project.tags.slice(0, 3).join(" / ")}</span><button aria-label={`Open project: ${project.title}`} onClick={() => select(index)}><span className={styles.projectCue} aria-hidden="true" />Open project ↗</button></div><span className={styles.chapterNumber}>{String(index + 1).padStart(2, "0")}</span></section>{index === 4 && <section className={styles.storyChapter} aria-label="Glass garden hall"><div><span className={styles.kicker}>THE GLASS GARDEN HALL</span></div></section>}</Fragment>)}
      <section className={styles.storyChapter}><div><span className={styles.kicker}>THE GARDEN ROOM · A MOMENT TO PAUSE</span><h2>Look out.<br /><em>Imagine what’s next.</em></h2><p>Take in the light, the view, and the ideas you’ve just walked through.</p><span className={styles.storyTags}>THE ISLAND · THE WORK · WHAT COMES NEXT</span></div><span className={styles.chapterNumber}>↗</span></section>
      <section className={styles.storyChapter}><div><span className={styles.kicker}>THE GARDEN TERRACE</span><h2>Your idea.<br /><em>Our next chapter.</em></h2><p>Have a product in mind, a problem to solve, or something worth building? Let’s talk.</p><a href="mailto:shijilkt27@gmail.com">Start a conversation ↗</a><a className={styles.contactPhone} href="tel:+919061444017">+91 90614 44017</a></div></section>
    </div>
    <header className={styles.topbar}><Link className={styles.brand} href="/Nwisland">SHIJIL<span>.DEV</span></Link><span className={styles.index}>ASA SHIJIL’S PROJECT GALLERY</span><Link className={styles.exit} href="/Nwisland">Island ↗</Link></header>
    {mode === "intro" && <section className={styles.welcome} aria-label="Gallery introduction"><span className={styles.kicker}>WELCOME TO THE EXHIBITION</span><h1>Ideas made<br /><em>tangible.</em></h1><p>Explore projects I’ve built. Scroll through the house, then select a wall display to open its project.</p><button onClick={skip}>Guided tour <span>↗</span></button><Link className={styles.skip} href="/projects">Browse projects ↗</Link></section>}
    {mode === "explore" && <>
      <div className={styles.exploreInfo}><span className={styles.kicker}>SELECTED WORK · {String(WORK.length).padStart(2, "0")} EXHIBITS</span><h1>Explore the work.</h1><p>Choose a display or use the project guide.</p></div>
      <div className={styles.hints}><span>W A S D / ARROWS · MOVE</span><span>DRAG · LOOK AROUND</span><span>SELECT A SCREEN · FOCUS</span></div>
      <div className={styles.mobileControls}><div><button aria-label="Move forward" onPointerDown={() => mobileMove.current.forward = 1} onPointerUp={() => mobileMove.current.forward = 0} onPointerLeave={() => mobileMove.current.forward = 0}>↑</button><button aria-label="Move backward" onPointerDown={() => mobileMove.current.forward = -1} onPointerUp={() => mobileMove.current.forward = 0} onPointerLeave={() => mobileMove.current.forward = 0}>↓</button></div><div><button aria-label="Move left" onPointerDown={() => mobileMove.current.side = -1} onPointerUp={() => mobileMove.current.side = 0} onPointerLeave={() => mobileMove.current.side = 0}>←</button><button aria-label="Move right" onPointerDown={() => mobileMove.current.side = 1} onPointerUp={() => mobileMove.current.side = 0} onPointerLeave={() => mobileMove.current.side = 0}>→</button></div></div>
    </>}
    {mode === "focus" && current && selected !== null && <section className={styles.focus} aria-label={`${current.title} project details`}><button autoFocus className={styles.back} onClick={back}>← Back to gallery</button><div className={styles.focusCard}><span className={styles.kicker}>EXHIBIT {String(selected + 1).padStart(2, "0")} / {String(WORK.length).padStart(2, "0")}</span><h1>{current.title}</h1><p className={styles.role}>{current.role}</p>{current.demoVideo && <video className={styles.focusVideo} key={current.slug} src={current.demoVideo} poster={`/exhibits/${current.slug}.jpg`} autoPlay={!reduced} muted loop playsInline controls />}<p className={styles.description}>{current.description}</p><p className={styles.outcome}>{current.outcome}</p><h2>Inside the project</h2><ul>{current.highlights.map(item => <li key={item}>{item}</li>)}</ul><div className={styles.tags}>{current.tags.map(tag => <span key={tag}>{tag}</span>)}</div><div className={styles.links}><Link href={`/projects/${current.slug}`}>Read case study ↗</Link>{current.link && <a href={current.link} target="_blank" rel="noopener noreferrer">Live project ↗</a>}{current.sourceLink && <a href={current.sourceLink} target="_blank" rel="noopener noreferrer">Source ↗</a>}</div></div></section>}
    <nav className={styles.navigator} aria-label="Project navigator"><button className={styles.previous} onClick={() => select(guideIndex === null ? WORK.length - 1 : (guideIndex - 1 + WORK.length) % WORK.length)}>← <span>Previous</span></button><ExhibitGuide current={guideIndex} select={select}/><button onClick={() => select(guideIndex === null ? 0 : (guideIndex + 1) % WORK.length)}><span>Next</span> →</button></nav>
    </>}
  </main>;
}
