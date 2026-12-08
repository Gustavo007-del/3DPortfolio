import type { Metadata } from "next";
import ProjectIndex from "@/components/Projects/ProjectIndex";

export const metadata: Metadata = {
  title: "Selected Projects | Asa Shijil",
  description: "Selected full-stack, mobile, and interactive projects by Asa Shijil.",
};

export default function ProjectsPage() {
  return <ProjectIndex />;
}
