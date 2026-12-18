import type { Metadata } from "next";
import { Studio } from "@/components/studio";

export const metadata: Metadata = { title: "Studio & material lab", description: "Meet the minds behind Kinetix. Explore our manifesto, experiment with live procedural materials and share a project brief." };

export default function StudioPage() {
  return <Studio />;
}
