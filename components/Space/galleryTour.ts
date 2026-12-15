import { projects } from "@/lib/portfolioData";
import mounts from "@/public/models/house-gallery/mounts.json";

// The physical mounts keep their original project IDs. Visitors now enter from
// the garden end, so the last mount is the first exhibit they encounter.
export const exhibitOrder = mounts.map(m => m.index).reverse();
export const exhibitNumber = (id: number) => String(exhibitOrder.indexOf(id) + 1).padStart(2, "0");

export type TourStop =
  | { kind: "courtyard" | "entry" | "hall" | "contact" }
  | { kind: "project"; id: number };

export const tour: TourStop[] = [{kind:"courtyard"}, {kind:"entry"}];
for (const id of exhibitOrder) {
  tour.push({kind:"project", id});
  if (id === 5) tour.push({kind:"hall"});
}
tour.push({kind:"contact"});

export const solarCareLogo = "/exhibits/solar-care.png";

export const entranceCards = ["kandakalankavu", "3d-island-portfolio", "texfix-mobile-app"].map(slug => {
  const project = projects.find(item => item.slug === slug)!;
  return { slug, title: project.title, href: project.link!, caption: project.category ?? "Temple website", image: `/exhibits/${slug}.jpg`, logo: false };
}).concat({
  slug: "solar-care", title: "Solar Care", caption: "Android app",
  image: solarCareLogo, logo: true,
  href: "https://play.google.com/store/apps/details?id=com.solarcare.app&pcampaignid=web_share",
});

export function adjacentExhibit(current: number, delta: number) {
  const n = exhibitOrder.length;
  return exhibitOrder[(exhibitOrder.indexOf(current) + delta + n) % n];
}
