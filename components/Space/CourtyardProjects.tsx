import { useEffect, useMemo } from "react";
import { useLoader } from "@react-three/fiber";
import * as THREE from "three";
import { entranceCards } from "./galleryTour";

// One image atlas and one pick surface for the entire hanging bay.
export default function CourtyardProjects() {
  const images = useLoader(THREE.TextureLoader, entranceCards.map(card => card.image));
  const atlas = useMemo(() => {
    const sheet = document.createElement("canvas");
    const cell = 448;
    sheet.width = cell * images.length;
    sheet.height = 320;
    const ctx = sheet.getContext("2d")!;
    images.forEach((texture,i) => {
      const x = cell*i;
      ctx.fillStyle = "#29372e";
      ctx.fillRect(x,0,cell,sheet.height);
      const image = texture.image as HTMLImageElement;
      if (entranceCards[i].logo) {
        ctx.fillStyle = "#000";
        ctx.fillRect(x+16,16,cell-32,202);
        const size = 174;
        ctx.drawImage(image,x+(cell-size)/2,30,size,size);
      } else {
        const scale = Math.max((cell-32)/image.width,202/image.height);
        const w = (cell-32)/scale, h = 202/scale;
        ctx.drawImage(image,(image.width-w)/2,(image.height-h)/2,w,h,x+16,16,cell-32,202);
      }
      ctx.fillStyle = "#f5eee2";
      ctx.font = "28px Georgia";
      ctx.fillText(entranceCards[i].title,x+18,262,cell-45);
      ctx.fillStyle = "#d3c4a4";
      ctx.font = "18px Arial";
      ctx.fillText("View live project  ↗",x+18,296);
    });
    const map = new THREE.CanvasTexture(sheet);
    map.colorSpace = THREE.SRGBColorSpace;
    map.anisotropy = 4;
    return map;
  },[images]);
  useEffect(()=>()=>atlas.dispose(),[atlas]);
  return <mesh name="Courtyard project wall" position={[4.68,1.42,-12.53]}
    onClick={event=>{
      if (!event.uv || event.delta>5) return;
      event.stopPropagation();
      const card = entranceCards[Math.min(entranceCards.length-1,Math.floor(event.uv.x*entranceCards.length))];
      if (card.href.startsWith("/")) window.location.assign(card.href);
      else window.open(card.href,"_blank","noopener,noreferrer");
    }}>
    <planeGeometry args={[6.18,1.11]}/>
    <meshBasicMaterial map={atlas} toneMapped={false}/>
  </mesh>;
}
