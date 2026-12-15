import { useRef, useState } from "react";
import Link from "next/link";
import "../Projects/Projects.module.css";
import ProjectArtwork from "@/components/Projects/ProjectArtwork";
import { projects } from "@/lib/portfolioData";
import { exhibitOrder } from "./galleryTour";
import styles from "./Gallery.module.css";

export function ProjectPreview({index}: {index:number}) {
  const project = projects[index];
  return <span className={styles.preview} aria-hidden="true">
    {project.demoVideo ? <img src={`/exhibits/${project.slug}.jpg`} alt="" /> : <ProjectArtwork project={project} compact/>}
  </span>;
}

export default function ExhibitGuide({current, select}: {current:number | null; select:(index:number)=>void}) {
  const dialog = useRef<HTMLDialogElement>(null);
  const [message,setMessage] = useState("");
  function show() {
    setMessage("");
    dialog.current?.showModal();
    dialog.current?.querySelector<HTMLButtonElement>('[aria-current="true"]')?.focus();
  }
  async function copy(slug:string) {
    const url = new URL(`/projects/${slug}`, window.location.origin).href;
    try {
      await navigator.clipboard.writeText(url);
      setMessage("Case-study link copied");
    } catch { setMessage(url); }
  }
  return <>
    <button onClick={show} aria-haspopup="dialog">Project guide</button>
    <dialog ref={dialog} className={styles.drawer} aria-label="Project guide" onClick={event=>{if(event.target===dialog.current) dialog.current.close();}}>
      <div>
        <header><h2>Project guide</h2><button onClick={()=>dialog.current?.close()} aria-label="Close project guide">Close ×</button></header>
        <ol>{exhibitOrder.map(index=>{ const project = projects[index]; return <li key={project.slug}>
          <button aria-current={current===index} onClick={()=>{dialog.current?.close();select(index);}}>
            <ProjectPreview index={index}/><span>{project.title}<small>{project.category ?? project.tags.slice(0,2).join(" · ")}</small></span>
          </button>
          <button aria-label={`Copy case-study link for ${project.title}`} onClick={()=>void copy(project.slug)}>Copy link</button>
        </li>; })}</ol>
        <p role="status">{message}</p><Link href="/projects">Browse all case studies ↗</Link>
      </div>
    </dialog>
  </>;
}
